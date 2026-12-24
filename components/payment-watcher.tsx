"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getPaymentStatus } from "@/app/(dashboard)/events/payment-actions";
import { LoadingIcon } from "@/components/loading";
import type { PaymentStatus } from "@/lib/duitku";

// Setelah kembali dari halaman pembayaran Duitku: tunggu webhook menandai order lunas.
// Hanya MEMBACA status dari DB; paket tidak pernah dinaikkan dari sini.

const POLL_MS = 3_000;
const MAX_POLLS = 40; // ±2 menit; QRIS/e-wallet biasanya < 10 detik

type Props = { orderId: string; planName: string; initialStatus: PaymentStatus };

export function PaymentWatcher({ orderId, planName, initialStatus }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (status !== "pending") return;
    let polls = 0;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      polls++;
      try {
        const res = await getPaymentStatus(orderId);
        if (stopped) return;
        if (res.ok && res.status !== "pending") {
          setStatus(res.status);
          // Muat ulang data server (paket, kuota) yang sudah diubah webhook.
          if (res.status === "paid") router.refresh();
          return;
        }
      } catch {
        // Sinyal putus: coba lagi di putaran berikutnya.
      }
      if (polls >= MAX_POLLS) setGaveUp(true);
      else timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [orderId, status, router]);

  if (status === "paid") {
    return (
      <Notice tone="success">
        Pembayaran diterima. Paket <strong>{planName}</strong> sudah aktif untuk event ini.
      </Notice>
    );
  }
  if (status === "expired" || status === "failed") {
    return (
      <Notice tone="error">
        Pembayaran {status === "expired" ? "kedaluwarsa" : "gagal"}. Paket tidak berubah; silakan coba lagi.
      </Notice>
    );
  }
  return (
    <Notice tone="info">
      {gaveUp ? (
        "Pembayaran belum kami terima. Jika Anda sudah membayar (mis. transfer VA), paket akan aktif otomatis setelah konfirmasi bank; cek lagi di Riwayat pembayaran."
      ) : (
        <div className="flex items-center gap-3">
          <LoadingIcon className="size-10 shrink-0" />
          <span>
            Menunggu konfirmasi pembayaran… Halaman ini diperbarui otomatis. Selesaikan pembayaran di aplikasi
            bank/e-wallet jika belum.
          </span>
        </div>
      )}
    </Notice>
  );
}

function Notice({ tone, children }: { tone: "info" | "success" | "error"; children: React.ReactNode }) {
  const styles = {
    info: "border-border bg-muted",
    success: "border-green-600/30 bg-green-600/10 text-green-900 dark:text-green-200",
    error: "border-destructive/30 bg-destructive/10 text-destructive",
  }[tone];
  return (
    <div role="status" className={`rounded-lg border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
