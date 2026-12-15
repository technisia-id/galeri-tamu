// Duitku POP API (createInvoice): konfigurasi + aturan murni (tanpa DB) agar bisa dites dengan Vitest.
// Panggilan HTTP ke Duitku API dan update DB ada di lib/payments.ts.
// Pola sama seperti dikasirin-dashboard (src/lib/payment-gateway.ts).
// Docs: https://docs.duitku.com/pop/en/

import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// ---------- konfigurasi (sandbox vs produksi) ----------

export type DuitkuConfig = {
  merchantCode: string;
  merchantKey: string;
  isProduction: boolean;
  /** Base URL Duitku POP API (createInvoice). */
  apiBaseUrl: string;
  /** Override URL callback per transaksi (tunnel/preview). Kosong = <appBaseUrl>/api/webhooks/duitku. */
  callbackUrl: string | null;
};

const SANDBOX_BASE_URL = "https://api-sandbox.duitku.com";
const PRODUCTION_BASE_URL = "https://api-prod.duitku.com";

export class DuitkuConfigError extends Error {}

type Env = Partial<Record<string, string | undefined>>;

/**
 * Baca konfigurasi Duitku dari env. `null` jika merchant code / key belum diisi (pembayaran dimatikan).
 * Melempar DuitkuConfigError jika deployment produksi Vercel memakai sandbox
 * (siapa pun bisa "membayar" lewat simulator sandbox).
 */
export function getDuitkuConfig(env: Env = process.env): DuitkuConfig | null {
  const merchantCode = env.DUITKU_MERCHANT_CODE?.trim() ?? "";
  const merchantKey = env.DUITKU_MERCHANT_KEY?.trim() ?? "";
  if (!merchantCode || !merchantKey) return null;

  const isProduction = env.DUITKU_IS_PRODUCTION === "true";
  if (env.VERCEL_ENV === "production" && !isProduction) {
    throw new DuitkuConfigError("Deployment produksi wajib DUITKU_IS_PRODUCTION=true dengan kredensial produksi.");
  }

  return {
    merchantCode,
    merchantKey,
    isProduction,
    apiBaseUrl: isProduction ? PRODUCTION_BASE_URL : SANDBOX_BASE_URL,
    callbackUrl: env.DUITKU_CALLBACK_URL?.trim() || null,
  };
}

// ---------- signature request & callback ----------

/** Header x-duitku-signature untuk createInvoice: SHA256(merchantCode + timestamp + merchantKey). */
export function buildRequestSignature(merchantCode: string, timestamp: string, merchantKey: string): string {
  return createHash("sha256")
    .update(`${merchantCode}${timestamp}${merchantKey}`)
    .digest("hex");
}

/** Signature callback Duitku: MD5(merchantCode + amount + merchantOrderId + merchantKey), hex huruf kecil. */
export function computeCallbackSignature(
  input: { merchantCode: string; amount: string; merchantOrderId: string },
  merchantKey: string,
): string {
  return createHash("md5")
    .update(`${input.merchantCode}${input.amount}${input.merchantOrderId}${merchantKey}`)
    .digest("hex");
}

/** Bandingkan signature callback dengan hasil hitung sendiri (waktu konstan) + cocokkan merchantCode. */
export function verifyCallbackSignature(
  callback: Pick<DuitkuCallback, "merchantCode" | "amount" | "merchantOrderId" | "signature">,
  config: Pick<DuitkuConfig, "merchantCode" | "merchantKey">,
): boolean {
  if (!config.merchantCode || !config.merchantKey) return false;
  if (callback.merchantCode !== config.merchantCode) return false;
  const expected = Buffer.from(
    computeCallbackSignature(
      {
        merchantCode: callback.merchantCode,
        amount: callback.amount,
        merchantOrderId: callback.merchantOrderId,
      },
      config.merchantKey,
    ),
    "utf8",
  );
  const received = Buffer.from(callback.signature.toLowerCase(), "utf8");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// ---------- callback (webhook) ----------

const stringOrNumber = z.union([z.string(), z.number().transform(String)]);

/** Field callback Duitku POP yang dipakai. Field lain tetap disimpan apa adanya di raw_payload. */
export const duitkuCallbackSchema = z.looseObject({
  merchantCode: z.string().min(1).max(60),
  amount: stringOrNumber.pipe(z.string().min(1).max(30)),
  merchantOrderId: z.string().min(1).max(100),
  resultCode: z.string().min(1).max(10),
  signature: z.string().min(1).max(128),
  productDetail: z.string().max(255).optional(),
  additionalParam: z.string().max(255).optional(),
  paymentCode: z.string().max(20).optional(),
  merchantUserId: z.string().max(100).optional(),
  reference: z.string().max(100).optional(),
  publisherOrderId: z.string().max(100).optional(),
  settlementDate: z.string().max(40).optional(),
});

export type DuitkuCallback = z.infer<typeof duitkuCallbackSchema>;

export type PaymentStatus = "pending" | "paid" | "expired" | "failed";

/**
 * resultCode callback Duitku POP -> status `payments`.
 * "00" = berhasil (lunas), "01" = gagal/dibatalkan. Kode lain diabaikan (`null`).
 */
export function mapResultCode(resultCode: string): PaymentStatus | null {
  switch (resultCode) {
    case "00":
      return "paid";
    case "01":
      return "failed";
    default:
      return null;
  }
}

/** amount Duitku ("49000" atau "49000.00") sama dengan jumlah rupiah di DB. */
export function amountMatches(amount: string, amountIdr: number): boolean {
  const value = Number(amount);
  return Number.isFinite(value) && value === amountIdr;
}
