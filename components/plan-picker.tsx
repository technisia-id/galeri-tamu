"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { startPayment } from "@/app/(dashboard)/events/payment-actions";
import { LoadingIcon } from "@/components/loading";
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
  const checkboxId = useId();
  const [agreed, setAgreed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function pay() {
    if (!agreed) {
      setMessage("Centang persetujuan Syarat & Ketentuan dan Kebijakan Refund terlebih dahulu.");
      return;
    }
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
    <div className="flex flex-col gap-3">
      <label
        htmlFor={checkboxId}
        className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground select-none"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            if (e.target.checked) setMessage(null);
          }}
          className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-input accent-coral"
        />
        <span>
          Saya setuju dengan{" "}
          <Link
            href="/syarat-ketentuan"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-2 hover:text-coral"
          >
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link
            href="/kebijakan-refund"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-2 hover:text-coral"
          >
            Kebijakan Refund
          </Link>
        </span>
      </label>

      <Button type="button" size="lg" className="h-11 w-full" disabled={pending || !agreed} onClick={pay}>
        {pending && <LoadingIcon className="size-5" />}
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
