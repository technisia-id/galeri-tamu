import Link from "next/link";
import { ArrowRight, QrCode } from "lucide-react";
import { GuestShell } from "@/components/public/guest-shell";
import { buttonVariants } from "@/components/ui/button";

export default function GuestEventNotFound() {
  return (
    <GuestShell>
      <div className="my-auto flex flex-col items-center rounded-3xl bg-card px-6 py-10 text-center shadow-[0_10px_30px_-14px_rgb(34_28_24/0.14)] ring-1 ring-ink/10">
        <span className="grid size-14 -rotate-6 place-items-center rounded-2xl bg-marigold text-ink shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink">
          <QrCode className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">
          Acara tidak ditemukan
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
          Link atau QR code mungkin salah ketik atau alamat acara sudah diubah oleh penyelenggara. Coba scan ulang QR di lokasi acara.
        </p>
        <Link
          href="/"
          className={buttonVariants({
            size: "lg",
            className: "mt-6 h-11 rounded-full px-6",
          })}
        >
          Ke halaman utama
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </GuestShell>
  );
}
