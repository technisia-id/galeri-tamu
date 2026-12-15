"use client";

import { useState, useTransition } from "react";
import { startPayment } from "@/app/(dashboard)/events/payment-actions";
import { Button } from "@/components/ui/button";

// Tombol bayar satu paket: buat invoice Duitku lewat Server Action, lalu arahkan langsung
// ke paymentUrl Duitku (sama seperti pola di dikasirin). Setelah selesai, Duitku
// mengembalikan organizer ke /events/[id]/plan?order=<id> untuk menunggu konfirmasi webhook.

type Props = {
  eventId: string;
  plan: "basic" | "premium";
  label: string;
};

export function PayButton({ eventId, plan, label }: Props) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function pay() {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await startPayment({ eventId, plan });
        if (!res.ok) {
          setMessage(res.message);
          return;
        }
        window.location.href = res.paymentUrl;
      } catch {
        setMessage("Gagal membuka halaman pembayaran. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" size="lg" className="h-11 w-full" disabled={pending} onClick={pay}>
        {pending ? "Mengarahkan ke pembayaran…" : label}
      </Button>
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}
