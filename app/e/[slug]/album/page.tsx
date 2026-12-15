import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Camera, Lock } from "lucide-react";
import { PublicAlbum } from "@/components/public-album";
import { CoverPill, GuestEventHero, GuestShell } from "@/components/public/guest-shell";
import { buttonVariants } from "@/components/ui/button";
import { getPublicEventBySlug } from "@/lib/events";
import { countApprovedPhotos, listAlbumPhotos } from "@/lib/photos";
import { publicObjectUrl } from "@/lib/r2";
import { isValidSlug } from "@/lib/slug";

export const metadata: Metadata = { title: "Album foto" };

// Album publik untuk tamu: hanya foto approved. Organizer bisa menonaktifkannya.
export default function GuestAlbumPage({ params }: PageProps<"/e/[slug]/album">) {
  return (
    <GuestShell wide>
      <Suspense fallback={<AlbumSkeleton />}>
        <GuestAlbum params={params} />
      </Suspense>
    </GuestShell>
  );
}

async function GuestAlbum({ params }: Pick<PageProps<"/e/[slug]/album">, "params">) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();

  const coverUrl = event.coverKey ? publicObjectUrl(event.coverKey) : null;
  const uploadHref = `/e/${slug}`;

  if (!event.albumEnabled) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <GuestEventHero
          eventId={event.id}
          name={event.name}
          eventDate={event.eventDate}
          coverUrl={coverUrl}
          compact
          badge={<CoverPill tone="closed">Album belum dibuka</CoverPill>}
        />
        <section className="flex flex-col items-center rounded-3xl bg-card p-6 text-center shadow-[0_10px_30px_-14px_rgb(34_28_24/0.12)] ring-1 ring-ink/10 sm:p-8">
          <span className="grid size-13 -rotate-6 place-items-center rounded-2xl bg-paper-deep text-ink ring-1 ring-ink/10">
            <Lock className="size-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-ink">
            Album belum dibuka
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
            Penyelenggara belum membuka album publik untuk acara ini. Cek lagi nanti, ya!
          </p>
          {event.uploadOpen && (
            <Link
              href={uploadHref}
              className={buttonVariants({
                size: "lg",
                className:
                  "mt-6 h-12 w-full rounded-full bg-coral text-base font-semibold text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink hover:bg-coral/90",
              })}
            >
              <Camera className="size-4" aria-hidden />
              Kirim foto ke acara
            </Link>
          )}
        </section>
      </div>
    );
  }

  const [page, totalApproved] = await Promise.all([
    listAlbumPhotos(event.id, slug, null),
    countApprovedPhotos(event.id),
  ]);

  return (
    <>
      <Link
        href={uploadHref}
        className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Halaman upload
      </Link>

      <GuestEventHero
        eventId={event.id}
        name={event.name}
        eventDate={event.eventDate}
        coverUrl={coverUrl}
        compact
        badge={
          <CoverPill tone="light">
            {totalApproved > 0 ? `${totalApproved.toLocaleString("id-ID")} foto` : "Album acara"}
          </CoverPill>
        }
        subtitle="Ketuk foto untuk memperbesar atau menyimpan kualitas aslinya ke HP kamu."
        actions={
          event.uploadOpen ? (
            <Link
              href={uploadHref}
              className={buttonVariants({
                size: "lg",
                className:
                  "h-11 w-full rounded-full bg-coral px-5 font-semibold text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink hover:bg-coral/90 sm:w-auto",
              })}
            >
              <Camera className="size-4" aria-hidden />
              Kirim foto Anda
            </Link>
          ) : undefined
        }
      />

      <PublicAlbum slug={slug} initialPage={page} uploadHref={event.uploadOpen ? uploadHref : undefined} />
    </>
  );
}

function AlbumSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Memuat album foto">
      <div className="h-9 w-36 animate-pulse rounded-full bg-paper-deep" />
      <div className="h-52 animate-pulse rounded-3xl bg-paper-deep" />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 md:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-paper-deep" />
        ))}
      </div>
    </div>
  );
}
