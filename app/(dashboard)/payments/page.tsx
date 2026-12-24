import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading";
import { Badge } from "@/components/ui/badge";
import { displayPaymentStatus, PAYMENT_STATUS_LABEL } from "@/lib/billing";
import { formatDateTime } from "@/lib/format";
import type { PaymentStatus } from "@/lib/duitku";
import { listPaymentsForUser } from "@/lib/payments";
import { formatRupiah, getPlan } from "@/lib/plans";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Riwayat pembayaran" };

export default function PaymentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Riwayat pembayaran</h1>
        <p className="text-sm text-muted-foreground">Semua pembayaran paket untuk event Anda.</p>
      </div>
      <Suspense fallback={<LoadingState label="Memuat riwayat…" />}>
        <PaymentList />
      </Suspense>
    </div>
  );
}

const STATUS_VARIANT: Record<PaymentStatus, "default" | "secondary" | "destructive" | "outline"> = {
  paid: "default",
  pending: "secondary",
  expired: "outline",
  failed: "destructive",
};

/** paymentCode Duitku (dan payment_type lama) -> nama metode yang dikenal organizer. */
const PAYMENT_TYPE_LABEL: Record<string, string> = {
  // Duitku paymentCode
  SP: "QRIS",
  NQ: "QRIS",
  GQ: "QRIS",
  LQ: "QRIS",
  SQ: "QRIS",
  OV: "OVO",
  DA: "DANA",
  SA: "ShopeePay",
  SL: "ShopeePay",
  LF: "LinkAja",
  LA: "LinkAja",
  BC: "BCA VA",
  M2: "Mandiri VA",
  I1: "BNI VA",
  BR: "BRI VA",
  BT: "Permata VA",
  VA: "Maybank VA",
  B1: "CIMB Niaga VA",
  A1: "ATM Bersama",
  NC: "BNC VA",
  BV: "BSI VA",
  VC: "Kartu kredit",
  FT: "Alfamart / Retail",
  IR: "Indomaret",
  // Data riwayat Midtrans lama (jika ada)
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  bank_transfer: "Transfer VA",
  echannel: "Mandiri Bill",
  credit_card: "Kartu kredit",
};

async function PaymentList() {
  const user = await requireUser();
  const rows = await listPaymentsForUser(user.id);

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">Belum ada pembayaran</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Naikkan paket dari halaman detail event untuk menambah kuota foto.
        </p>
      </div>
    );
  }

  const now = new Date();
  return (
    <ul className="divide-y rounded-xl border">
      {rows.map((p) => {
        const status = displayPaymentStatus(p.status, p.createdAt, now);
        const method = p.paymentType ? (PAYMENT_TYPE_LABEL[p.paymentType] ?? p.paymentType) : null;
        return (
          <li key={p.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Link href={`/events/${p.eventId}/plan`} className="block truncate font-medium hover:underline">
                {p.eventName}
              </Link>
              <p className="text-sm text-muted-foreground">
                Paket {getPlan(p.plan).name} · {formatDateTime(p.paidAt ?? p.createdAt)}
                {method && ` · ${method}`}
              </p>
              <p className="font-mono text-xs text-muted-foreground">Order {p.id}</p>
            </div>
            <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
              <span className="font-semibold">{formatRupiah(p.amount)}</span>
              <Badge variant={STATUS_VARIANT[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
