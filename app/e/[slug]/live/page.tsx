import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { LiveSlideshow } from "@/components/live-slideshow";
import { LoadingState } from "@/components/loading";
import { getPublicEventBySlug } from "@/lib/events";
import { getPlan } from "@/lib/plans";
import { publicObjectUrl } from "@/lib/r2";
import { normalizeSlideshowSettings } from "@/lib/slideshow";
import { isValidSlug } from "@/lib/slug";
import { getGuestEventUrl } from "@/lib/url";

export const metadata: Metadata = { title: "Slideshow", robots: { index: false } };

// Slideshow layar penuh untuk proyektor/TV (publik, read-only). Foto dimuat klien lewat
// polling feed; gambar langsung dari CDN R2.
export default function LiveSlideshowPage({ params }: PageProps<"/e/[slug]/live">) {
  return (
    <main className="fixed inset-0 overflow-hidden bg-night text-paper">
      <Suspense fallback={<LoadingState label="Menyiapkan slideshow…" tone="dark" className="min-h-dvh" />}>
        <Live params={params} />
      </Suspense>
    </main>
  );
}

async function Live({ params }: Pick<PageProps<"/e/[slug]/live">, "params">) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();

  const guestUrl = await getGuestEventUrl(slug);
  // QR dibuat di server (library qrcode tidak ikut bundle klien). Margin 1: sudah ada kartu putih.
  const qrDataUrl = await QRCode.toDataURL(guestUrl, { width: 320, margin: 1, errorCorrectionLevel: "M" });
  const settings = normalizeSlideshowSettings(event.slideshowSettings);
  const coverUrl = event.coverKey ? publicObjectUrl(event.coverKey) : null;

  return (
    <LiveSlideshow
      slug={slug}
      eventName={event.name}
      coverUrl={coverUrl}
      qrDataUrl={qrDataUrl}
      initialSettings={{
        intervalSeconds: settings.intervalSeconds,
        showGuestName: settings.showGuestName,
        watermark: getPlan(event.plan).watermark,
      }}
    />
  );
}
