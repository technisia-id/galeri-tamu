import { NextResponse } from "next/server";
import {
  duitkuCallbackSchema,
  DuitkuConfigError,
  getDuitkuConfig,
  verifyCallbackSignature,
  type DuitkuConfig,
} from "@/lib/duitku";
import { applyDuitkuCallback, type NotificationOutcome } from "@/lib/payments";

// Callback HTTP(S) Duitku POP (dikirim ke callbackUrl saat createInvoice).
// SATU-SATUNYA jalur yang menaikkan paket event. Respons non-2xx membuat Duitku mengulang
// pengiriman, jadi error sementara (DB) -> 500, data yang memang salah -> 4xx.
export const maxDuration = 30;

function loadConfig(): DuitkuConfig | null {
  try {
    return getDuitkuConfig();
  } catch (err) {
    if (!(err instanceof DuitkuConfigError)) throw err;
    console.error("[duitku-webhook] konfigurasi salah:", err.message);
    return null;
  }
}

/** Duitku POP mengirim callback sebagai application/x-www-form-urlencoded, atau JSON. */
async function readCallbackBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const text = await request.text().catch(() => "");
    if (!text) return null;
    return Object.fromEntries(new URLSearchParams(text).entries());
  }
  const text = await request.text().catch(() => "");
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    // Fallback jika Duitku mengirim form-urlencoded tanpa header content-type eksplisit.
    if (text.includes("merchantOrderId=")) {
      return Object.fromEntries(new URLSearchParams(text).entries());
    }
    return null;
  }
}

export async function POST(request: Request) {
  const config = loadConfig();
  if (!config) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const body = await readCallbackBody(request);
  const parsed = duitkuCallbackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  const callback = parsed.data;

  if (!verifyCallbackSignature(callback, config)) {
    console.warn("[duitku-webhook] signature tidak valid", { orderId: callback.merchantOrderId });
    return NextResponse.json({ error: "invalid_signature" }, { status: 403 });
  }

  let outcome: NotificationOutcome;
  try {
    outcome = await applyDuitkuCallback(callback);
  } catch (error) {
    console.error("[duitku-webhook] gagal menyimpan", { orderId: callback.merchantOrderId, error });
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }

  switch (outcome.kind) {
    case "unknown_order":
      console.warn("[duitku-webhook] order tidak dikenal", { orderId: callback.merchantOrderId });
      return NextResponse.json({ ignored: "unknown_order" });
    case "amount_mismatch":
      console.error("[duitku-webhook] jumlah tidak cocok, paket TIDAK dinaikkan", {
        orderId: callback.merchantOrderId,
        amount: callback.amount,
      });
      return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
    case "paid":
      console.info("[duitku-webhook] lunas", outcome);
      return NextResponse.json({ ok: true, status: "paid", upgraded: outcome.upgraded });
    case "ignored":
      console.info("[duitku-webhook] resultCode diabaikan", outcome);
      return NextResponse.json({ ok: true, ignored: outcome.resultCode });
    default:
      return NextResponse.json({ ok: true, result: outcome.kind });
  }
}
