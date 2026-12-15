import "server-only";
import Image from "next/image";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// QR dibuat di server sebagai PNG data URL, jadi library qrcode tidak ikut ke bundle klien.
// 1024px cukup tajam untuk dicetak di poster A5/A4.
export async function EventQr({ url, slug }: { url: string; slug: string }) {
  const dataUrl = await QRCode.toDataURL(url, {
    width: 1024,
    margin: 2,
    errorCorrectionLevel: "M",
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-2xl bg-white p-3 shadow-[4px_4px_0_0_var(--color-ink)] ring-1 ring-ink">
        <Image src={dataUrl} alt={`QR code menuju ${url}`} width={200} height={200} unoptimized className="size-48" />
      </div>
      <a href={dataUrl} download={`qr-${slug}.png`} className={buttonVariants({ className: "h-10 w-full rounded-full" })}>
        <Download aria-hidden />
        Unduh QR (PNG)
      </a>
    </div>
  );
}
