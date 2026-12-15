import "server-only";
import { and, desc, eq, gt, ne, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";
import { getDb } from "@/db";
import { events, payments, type PaymentRawPayload } from "@/db/schema";
import { PAYMENT_EXPIRY_MINUTES } from "./billing";
import {
  amountMatches,
  buildRequestSignature,
  mapResultCode,
  type DuitkuCallback,
  type DuitkuConfig,
  type PaymentStatus,
} from "./duitku";
import { computeStorageExpiresAt, getPlan, type PlanId } from "./plans";

// Pembayaran paket via Duitku POP API (createInvoice). Paket event HANYA dinaikkan di
// applyDuitkuCallback (dipanggil webhook setelah signature terverifikasi), tidak pernah
// dari redirect returnUrl klien.

// ---------- membuat order ----------

export type NewPaymentInput = {
  userId: string;
  eventId: string;
  plan: PlanId;
  amount: number;
};

/**
 * Order pending yang masih bisa dibayar dengan URL invoice Duitku yang sama (organizer
 * menekan "Bayar" lagi sebelum invoice kedaluwarsa). Hanya jika belum ada callback masuk.
 */
export async function findReusablePayment(
  input: NewPaymentInput,
): Promise<{ orderId: string; paymentUrl: string } | null> {
  const reuseMinutes = PAYMENT_EXPIRY_MINUTES - 10;
  const [row] = await getDb()
    .select({ id: payments.id, rawPayload: payments.rawPayload })
    .from(payments)
    .where(
      and(
        eq(payments.userId, input.userId),
        eq(payments.eventId, input.eventId),
        eq(payments.plan, input.plan),
        eq(payments.amount, input.amount),
        eq(payments.provider, "duitku"),
        eq(payments.status, "pending"),
        gt(payments.createdAt, sql`now() - make_interval(mins => ${reuseMinutes})`),
        sql`(${payments.rawPayload} -> 'duitku') is not null`,
        sql`(${payments.rawPayload} -> 'notification') is null`,
      ),
    )
    .orderBy(desc(payments.createdAt))
    .limit(1);
  const paymentUrl = row?.rawPayload?.duitku?.paymentUrl;
  return row && paymentUrl ? { orderId: row.id, paymentUrl } : null;
}

/** Baris `payments` status pending. merchantOrderId Duitku = provider_ref = id pembayaran (ULID). */
export async function createPendingPayment(input: NewPaymentInput): Promise<string> {
  const id = ulid();
  await getDb().insert(payments).values({
    id,
    eventId: input.eventId,
    userId: input.userId,
    plan: input.plan,
    amount: input.amount,
    provider: "duitku",
    providerRef: id,
    status: "pending",
  });
  return id;
}

export async function attachDuitkuInvoice(
  paymentId: string,
  duitku: NonNullable<PaymentRawPayload["duitku"]>,
) {
  await getDb()
    .update(payments)
    .set({ rawPayload: { duitku } })
    .where(eq(payments.id, paymentId));
}

/** Duitku API menolak order: tandai gagal supaya tidak tampil sebagai "menunggu pembayaran". */
export async function markPaymentFailed(paymentId: string) {
  await getDb()
    .update(payments)
    .set({ status: "failed" })
    .where(and(eq(payments.id, paymentId), eq(payments.status, "pending")));
}

const duitkuInvoiceResponseSchema = z.object({
  paymentUrl: z.string().url(),
  reference: z.string().min(1).optional(),
});

export class DuitkuApiError extends Error {}

export type DuitkuInvoiceInput = {
  orderId: string;
  amount: number;
  plan: PlanId;
  eventName: string;
  customer: { name: string | null; email: string | null };
  callbackUrl: string;
  returnUrl: string;
};

/** POST /api/merchant/createInvoice -> paymentUrl untuk redirect ke halaman pembayaran Duitku. */
export async function createDuitkuInvoice(
  config: DuitkuConfig,
  input: DuitkuInvoiceInput,
): Promise<{ reference: string; paymentUrl: string }> {
  const plan = getPlan(input.plan);
  const timestamp = String(Date.now());
  const description = `Paket ${plan.name} - ${input.eventName}`.slice(0, 100);
  const customerName = input.customer.name?.trim().slice(0, 100) || "Organizer";
  const customerEmail = input.customer.email?.trim() || "";

  let res: Response;
  try {
    res = await fetch(`${config.apiBaseUrl}/api/merchant/createInvoice`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-duitku-signature": buildRequestSignature(config.merchantCode, timestamp, config.merchantKey),
        "x-duitku-timestamp": timestamp,
        "x-duitku-merchantcode": config.merchantCode,
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        paymentAmount: Math.round(input.amount),
        merchantOrderId: input.orderId,
        productDetails: description,
        email: customerEmail,
        phoneNumber: "",
        customerVaName: customerName,
        callbackUrl: input.callbackUrl,
        returnUrl: input.returnUrl,
        expiryPeriod: PAYMENT_EXPIRY_MINUTES,
        itemDetails: [
          {
            name: description,
            price: Math.round(input.amount),
            quantity: 1,
          },
        ],
        customerDetail: {
          firstName: customerName,
          email: customerEmail,
          phoneNumber: "",
        },
      }),
    });
  } catch (err) {
    throw new DuitkuApiError(`Duitku API tidak bisa dihubungi: ${String(err)}`);
  }

  const body: unknown = await res.json().catch(() => null);
  const parsed = duitkuInvoiceResponseSchema.safeParse(body);
  if (!res.ok || !parsed.success) {
    throw new DuitkuApiError(`Duitku API ${res.status}: ${JSON.stringify(body)}`);
  }
  return {
    reference: parsed.data.reference ?? input.orderId,
    paymentUrl: parsed.data.paymentUrl,
  };
}

// ---------- callback (webhook) ----------

export type NotificationOutcome =
  | { kind: "unknown_order" }
  | { kind: "amount_mismatch"; paymentId: string }
  | { kind: "ignored"; paymentId: string; resultCode: string }
  | { kind: "paid"; paymentId: string; eventId: string; upgraded: boolean }
  | { kind: "already_paid"; paymentId: string }
  | { kind: "status_updated"; paymentId: string; status: PaymentStatus }
  | { kind: "unchanged"; paymentId: string };

/** raw_payload || {"notification": ...}; data invoice Duitku tetap tersimpan. */
function withNotification(notification: DuitkuCallback) {
  return sql`coalesce(${payments.rawPayload}, '{}'::jsonb) || ${JSON.stringify({ notification })}::jsonb`;
}

/**
 * Terapkan callback Duitku yang SUDAH diverifikasi signature-nya. Idempoten berdasarkan
 * provider_ref (merchantOrderId): callback yang dikirim ulang tidak mengubah apa pun lagi.
 *
 * Lunas: update `payments` + naikkan paket event dalam SATU transaksi (db.batch neon-http).
 * Paket hanya naik (enum plan_t free < basic < premium), tidak pernah turun, jadi order
 * Basic yang lunas setelah order Premium tidak menurunkan event.
 */
export async function applyDuitkuCallback(
  callback: DuitkuCallback,
): Promise<NotificationOutcome> {
  const db = getDb();
  const [payment] = await db
    .select({
      id: payments.id,
      eventId: payments.eventId,
      plan: payments.plan,
      amount: payments.amount,
      eventDate: events.eventDate,
    })
    .from(payments)
    .innerJoin(events, eq(events.id, payments.eventId))
    .where(and(eq(payments.providerRef, callback.merchantOrderId), eq(payments.provider, "duitku")))
    .limit(1);
  if (!payment) return { kind: "unknown_order" };

  if (!amountMatches(callback.amount, payment.amount)) {
    return { kind: "amount_mismatch", paymentId: payment.id };
  }

  const status = mapResultCode(callback.resultCode);
  if (status === null) {
    return { kind: "ignored", paymentId: payment.id, resultCode: callback.resultCode };
  }

  if (status === "paid") {
    const plan = getPlan(payment.plan);
    const storageExpiresAt = computeStorageExpiresAt(plan.id, payment.eventDate).toISOString();
    const [paidRows, upgradedRows] = await db.batch([
      db
        .update(payments)
        .set({ status: "paid", paidAt: sql`now()`, rawPayload: withNotification(callback) })
        .where(and(eq(payments.id, payment.id), ne(payments.status, "paid")))
        .returning({ id: payments.id }),
      db
        .update(events)
        .set({
          plan: plan.id,
          photoLimit: sql`greatest(${events.photoLimit}, ${plan.photoLimit})`,
          storageExpiresAt: sql`greatest(${events.storageExpiresAt}, ${storageExpiresAt}::timestamptz)`,
        })
        .where(
          and(
            eq(events.id, payment.eventId),
            sql`${events.plan} < ${plan.id}::plan_t`,
            sql`exists (select 1 from ${payments} where ${payments.id} = ${payment.id} and ${payments.status} = 'paid')`,
          ),
        )
        .returning({ id: events.id }),
    ]);
    if (paidRows.length === 0) return { kind: "already_paid", paymentId: payment.id };
    return { kind: "paid", paymentId: payment.id, eventId: payment.eventId, upgraded: upgradedRows.length > 0 };
  }

  // failed: hanya dari pending (lunas, kedaluwarsa, gagal = final).
  const rows = await db
    .update(payments)
    .set({ status, rawPayload: withNotification(callback) })
    .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")))
    .returning({ id: payments.id });
  return rows.length > 0
    ? { kind: "status_updated", paymentId: payment.id, status }
    : { kind: "unchanged", paymentId: payment.id };
}

// ---------- baca (organizer; selalu difilter user_id) ----------

export type PaymentRow = {
  id: string;
  eventId: string;
  eventName: string;
  plan: PlanId;
  amount: number;
  status: PaymentStatus;
  createdAt: Date;
  paidAt: Date | null;
  paymentType: string | null;
};

const HISTORY_LIMIT = 100;

export async function listPaymentsForUser(userId: string, eventId?: string): Promise<PaymentRow[]> {
  return getDb()
    .select({
      id: payments.id,
      eventId: payments.eventId,
      eventName: events.name,
      plan: payments.plan,
      amount: payments.amount,
      status: payments.status,
      createdAt: payments.createdAt,
      paidAt: payments.paidAt,
      paymentType: sql<string | null>`coalesce(${payments.rawPayload} -> 'notification' ->> 'paymentCode', ${payments.rawPayload} -> 'notification' ->> 'payment_type')`,
    })
    .from(payments)
    .innerJoin(events, eq(events.id, payments.eventId))
    .where(and(eq(payments.userId, userId), eventId ? eq(payments.eventId, eventId) : undefined))
    .orderBy(desc(payments.createdAt))
    .limit(HISTORY_LIMIT);
}

export async function getPaymentForUser(userId: string, paymentId: string) {
  const [row] = await getDb()
    .select({ id: payments.id, eventId: payments.eventId, plan: payments.plan, status: payments.status })
    .from(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.userId, userId)))
    .limit(1);
  return row ?? null;
}
