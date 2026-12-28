import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/dashboard/brand";
import { DemoFeed } from "@/components/demo-feed";
import { LoadingState } from "@/components/loading";
import { countDemoPosts, listDemoPosts } from "@/lib/demo";
import { readGuestToken } from "@/lib/guest";

export const metadata: Metadata = {
  title: "Feed Publik Demo",
  description:
    "Coba unggah foto ke feed sosial publik Galeri Tamu. Setiap foto disaring otomatis oleh Bot Penjaga Galeri.",
  alternates: { canonical: "/demo" },
  openGraph: {
    url: "/demo",
    title: "Feed Publik Demo · Galeri Tamu",
    description:
      "Coba unggah foto ke feed sosial publik Galeri Tamu. Setiap foto disaring otomatis oleh Bot Penjaga Galeri.",
  },
};

export default function DemoPage() {
  return (
    <div className="relative flex flex-1 flex-col overflow-x-clip">
      {/* Latar dekoratif hangat */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(to_bottom,black_25%,transparent)] bg-[radial-gradient(var(--color-paper-deep)_1.5px,transparent_1.5px)] [background-size:20px_20px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-marigold/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-48 -left-28 size-72 rounded-full bg-coral/15 blur-3xl"
      />

      <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BrandLogo responsive />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lagoon/12 px-2.5 py-1 text-xs font-bold text-lagoon ring-1 ring-lagoon/20">
              <ShieldCheck className="size-3.5" aria-hidden />
              Feed Publik
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-full px-3.5 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink sm:inline-flex"
            >
              Beranda
            </Link>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-coral"
            >
              Buat event
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<LoadingState label="Memuat feed publik…" />}>
          <DemoFeedLoader />
        </Suspense>
      </main>
    </div>
  );
}

async function DemoFeedLoader() {
  const guestToken = await readGuestToken();
  const [initialPage, totalCount] = await Promise.all([
    listDemoPosts({ guestToken }),
    countDemoPosts(),
  ]);

  return <DemoFeed initialPage={initialPage} initialTotal={totalCount} />;
}
