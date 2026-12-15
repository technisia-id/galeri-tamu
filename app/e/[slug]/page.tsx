import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, BookImage, Heart, Sparkles } from "lucide-react";
import { GuestUploader } from "@/components/guest-uploader";
import { CoverPill, GuestEventHero, GuestShell } from "@/components/public/guest-shell";
import { buttonVariants } from "@/components/ui/button";
import { getPublicEventBySlug } from "@/lib/events";
import { countQuotaPhotos } from "@/lib/photos";
import { GUEST_MESSAGES, remainingPhotos } from "@/lib/quota";
import { publicObjectUrl } from "@/lib/r2";
import { isValidSlug } from "@/lib/slug";

export const metadata: Metadata = { title: "Kirim foto" };

// Halaman tamu (publik, tanpa login). Cookie guest_token di-set oleh proxy.ts.
export default function GuestEventPage({ params }: PageProps<"/e/[slug]">) {
  return (
    <GuestShell>
      <Suspense fallback={<GuestEventSkeleton />}>
        <GuestEvent params={params} />
      </Suspense>
    </GuestShell>
  );
}

async function GuestEvent({ params }: Pick<PageProps<"/e/[slug]">, "params">) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();

  const photoCount = await countQuotaPhotos(event.id);
  const full = remainingPhotos({ photoCount, photoLimit: event.photoLimit }) === 0;
  const coverUrl = event.coverKey ? publicObjectUrl(event.coverKey) : null;
  const canUpload = event.uploadOpen && !full;
  const albumHref = event.albumEnabled ? `/e/${slug}/album` : undefined;

  const badge = !event.uploadOpen ? (
    <CoverPill tone="closed">Upload ditutup</CoverPill>
  ) : full ? (
    <CoverPill tone="closed">Album penuh</CoverPill>
  ) : photoCount > 0 ? (
    <CoverPill tone="live">{photoCount.toLocaleString("id-ID")} foto terkumpul</CoverPill>
  ) : (
    <CoverPill tone="live">Siap terima foto</CoverPill>
  );

  const subtitle = canUpload
    ? event.moderationMode === "manual"
      ? "Abadikan momen terbaikmu. Foto akan tampil di layar setelah disetujui penyelenggara."
      : "Abadikan momen terbaikmu — foto akan langsung tampil di layar acara."
    : undefined;

  return (
    <>
      <GuestEventHero
        eventId={event.id}
        name={event.name}
        eventDate={event.eventDate}
        coverUrl={coverUrl}
        badge={badge}
        subtitle={subtitle}
      />

      {!event.uploadOpen ? (
        <ClosedNotice
          icon={Heart}
          tone="marigold"
          title="Upload foto sudah ditutup"
          message={GUEST_MESSAGES.upload_closed}
          albumHref={albumHref}
        />
      ) : full ? (
        <ClosedNotice
          icon={Sparkles}
          tone="coral"
          title="Album foto sudah penuh"
          message={GUEST_MESSAGES.quota_full}
          albumHref={albumHref}
        />
      ) : (
        <GuestUploader
          slug={slug}
          manualModeration={event.moderationMode === "manual"}
          albumHref={albumHref}
        />
      )}

      {canUpload && albumHref && (
        <Link
          href={albumHref}
          className="group flex items-center gap-3.5 rounded-2xl bg-card px-4 py-3.5 text-left ring-1 ring-ink/10 transition-all hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-ink)] hover:ring-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lagoon/12 text-lagoon">
            <BookImage className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">Lihat album foto acara</span>
            <span className="block text-xs text-ink-soft">Jelajahi & unduh foto dari tamu lainnya</span>
          </span>
          <ArrowRight
            className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
            aria-hidden
          />
        </Link>
      )}
    </>
  );
}

function ClosedNotice({
  icon: Icon,
  tone,
  title,
  message,
  albumHref,
}: {
  icon: typeof Heart;
  tone: "marigold" | "coral";
  title: string;
  message: string;
  albumHref?: string;
}) {
  return (
    <section className="flex flex-col items-center rounded-3xl bg-card p-6 text-center shadow-[0_10px_30px_-14px_rgb(34_28_24/0.12)] ring-1 ring-ink/10 sm:p-7">
      <span
        className={
          tone === "marigold"
            ? "grid size-13 -rotate-6 place-items-center rounded-2xl bg-marigold/30 text-ink ring-1 ring-marigold/60"
            : "grid size-13 -rotate-6 place-items-center rounded-2xl bg-coral/15 text-coral ring-1 ring-coral/35"
        }
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-ink">{title}</h2>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">{message}</p>
      {albumHref && (
        <Link
          href={albumHref}
          className={buttonVariants({
            size: "lg",
            className: "mt-6 h-12 w-full rounded-full text-base font-semibold",
          })}
        >
          <BookImage className="size-4" aria-hidden />
          Lihat album foto acara
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </section>
  );
}

function GuestEventSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Memuat halaman acara">
      <div className="overflow-hidden rounded-3xl bg-card ring-1 ring-ink/10">
        <div className="h-32 animate-pulse bg-paper-deep" />
        <div className="flex flex-col gap-2.5 px-5 pt-9 pb-6">
          <div className="h-7 w-2/3 animate-pulse rounded-lg bg-paper-deep" />
          <div className="h-4 w-40 animate-pulse rounded bg-paper-deep" />
          <div className="mt-1 h-4 w-full animate-pulse rounded bg-paper-deep" />
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-3xl bg-card p-5 ring-1 ring-ink/10">
        <div className="h-12 animate-pulse rounded-2xl bg-paper-deep" />
        <div className="h-16 animate-pulse rounded-2xl bg-paper-deep" />
        <div className="h-16 animate-pulse rounded-2xl bg-paper-deep" />
      </div>
    </div>
  );
}
