// Tipe + teks pembayaran yang dipakai bersama server dan klien (tanpa import modul server).

import type { PaymentStatus } from "./duitku";
import type { PlanId } from "./plans";

/** Masa berlaku invoice Duitku (menit). Order pending yang lebih muda dari ini dipakai ulang. */
export const PAYMENT_EXPIRY_MINUTES = 60;

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Menunggu pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  failed: "Gagal",
};

/**
 * Status untuk ditampilkan. Order yang tidak pernah diselesaikan di halaman Duitku tidak
 * selalu mengirim callback gagal, jadi tetap `pending` di DB.
 */
export function displayPaymentStatus(status: PaymentStatus, createdAt: Date, now = new Date()): PaymentStatus {
  if (status !== "pending") return status;
  // Batas 24 jam agar VA/QRIS yang sudah dipilih tetap punya waktu konfirmasi.
  return now.getTime() - createdAt.getTime() > 24 * 60 * 60 * 1000 ? "expired" : status;
}

/** Hasil Server Action startPayment. */
export type StartPaymentResult =
  | { ok: true; orderId: string; paymentUrl: string }
  | { ok: false; message: string };

export type PaymentStatusResult =
  | { ok: true; status: PaymentStatus; plan: PlanId }
  | { ok: false; message: string };
