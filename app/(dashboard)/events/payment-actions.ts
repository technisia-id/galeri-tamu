"use server";

import type { PaymentStatusResult, StartPaymentResult } from "@/lib/billing";
import { DuitkuConfigError, getDuitkuConfig, type DuitkuConfig } from "@/lib/duitku";
import { getOwnedEvent } from "@/lib/events";
import {
  attachDuitkuInvoice,
  createDuitkuInvoice,
  createPendingPayment,
  findReusablePayment,
  getPaymentForUser,
  markPaymentFailed,
} from "@/lib/payments";
import { upgradePriceIdr } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/url";
import { paymentIdSchema, startPaymentInputSchema } from "@/lib/validation";

// Pembayaran paket via Duitku POP API (createInvoice). Action ini hanya MEMBUAT order
// (status pending) dan mengembalikan paymentUrl untuk redirect. Paket naik hanya lewat
// webhook /api/webhooks/duitku.

const UNAVAILABLE = "Pembayaran sedang tidak tersedia. Coba lagi beberapa saat lagi.";

function duitkuConfig(): DuitkuConfig | null {
  try {
    return getDuitkuConfig();
  } catch (err) {
    if (err instanceof DuitkuConfigError) {
      console.error("[duitku] konfigurasi salah:", err.message);
      return null;
    }
    throw err;
  }
}

export async function startPayment(input: { eventId: string; plan: string }): Promise<StartPaymentResult> {
  const parsed = startPaymentInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." };

  const user = await requireUser();
  const event = await getOwnedEvent(user.id, parsed.data.eventId);
  if (!event) return { ok: false, message: "Event tidak ditemukan." };

  const amount = upgradePriceIdr(event.plan, parsed.data.plan);
  if (amount === null || amount <= 0) {
    return { ok: false, message: "Event ini sudah memakai paket yang sama atau lebih tinggi." };
  }

  const config = duitkuConfig();
  if (!config) return { ok: false, message: UNAVAILABLE };

  const order = { userId: user.id, eventId: event.id, plan: parsed.data.plan, amount };
  const reusable = await findReusablePayment(order);
  if (reusable) return { ok: true, ...reusable };

  const orderId = await createPendingPayment(order);
  try {
    const appBaseUrl = await getAppBaseUrl();
    const invoice = await createDuitkuInvoice(config, {
      orderId,
      amount,
      plan: order.plan,
      eventName: event.name,
      customer: { name: user.name, email: user.email },
      callbackUrl: config.callbackUrl ?? `${appBaseUrl}/api/webhooks/duitku`,
      // Hanya untuk mengembalikan organizer ke halaman paket. Status di URL ini diabaikan.
      returnUrl: `${appBaseUrl}/events/${event.id}/plan?order=${orderId}`,
    });
    await attachDuitkuInvoice(orderId, invoice);
    return { ok: true, orderId, paymentUrl: invoice.paymentUrl };
  } catch (err) {
    console.error("[duitku] gagal membuat invoice", orderId, err);
    await markPaymentFailed(orderId);
    return { ok: false, message: UNAVAILABLE };
  }
}

/** Dipoll halaman paket setelah kembali dari halaman pembayaran Duitku. Hanya MEMBACA status dari DB. */
export async function getPaymentStatus(rawOrderId: string): Promise<PaymentStatusResult> {
  const parsed = paymentIdSchema.safeParse(rawOrderId);
  if (!parsed.success) return { ok: false, message: "Pembayaran tidak ditemukan." };
  const user = await requireUser();
  const payment = await getPaymentForUser(user.id, parsed.data);
  if (!payment) return { ok: false, message: "Pembayaran tidak ditemukan." };
  return { ok: true, status: payment.status, plan: payment.plan };
}
