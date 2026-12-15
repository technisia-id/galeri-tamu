"use client";

import Link from "next/link";
import { Camera, Download, ImageOff, Images, LoaderCircle, RotateCw } from "lucide-react";
import { useState } from "react";
import { Lightbox } from "@/components/lightbox";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AlbumPhoto, Page } from "@/lib/gallery";
import { useInfiniteList } from "@/lib/use-infinite-list";
import { cn } from "@/lib/utils";

type Props = {
  slug: string;
  initialPage: Page<AlbumPhoto>;
  uploadHref?: string;
};

async function fetchAlbumPage(slug: string, cursor: string): Promise<Page<AlbumPhoto>> {
  const res = await fetch(`/api/events/${encodeURIComponent(slug)}/album?cursor=${encodeURIComponent(cursor)}`);
  if (!res.ok) throw new Error(`album ${res.status}`);
  return (await res.json()) as Page<AlbumPhoto>;
}

/**
 * Unduh lewat blob agar nama file rapi dan browser menyimpan (bukan membuka) gambar.
 * Atribut `download` diabaikan untuk URL lintas origin, jadi file diambil dulu (butuh CORS
 * GET di bucket R2, lihat scripts/r2-cors.mjs). Jika gagal, buka gambarnya di tab baru.
 */
async function downloadPhoto(photo: AlbumPhoto) {
  if (!photo.downloadUrl) return;
  try {
    const res = await fetch(photo.downloadUrl, { mode: "cors" });
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = photo.downloadName;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch {
    window.open(photo.downloadUrl, "_blank", "noopener");
  }
}

export function PublicAlbum({ slug, initialPage, uploadHref }: Props) {
  const { items, hasMore, loading, error, loadMore, setSentinel } = useInfiniteList(initialPage, (cursor) =>
    fetchAlbumPage(slug, cursor),
  );
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  if (items.length === 0 && !hasMore) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-card px-6 py-12 text-center shadow-[0_10px_30px_-14px_rgb(34_28_24/0.1)] ring-1 ring-ink/10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-14 -right-14 size-44 rounded-full bg-marigold/20 blur-2xl"
        />
        <div className="relative flex flex-col items-center">
          <span className="grid size-14 -rotate-6 place-items-center rounded-2xl bg-paper-deep text-ink shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink">
            <Images className="size-7" aria-hidden />
          </span>
          <h2 className="mt-5 font-display text-xl font-semibold tracking-tight text-ink">
            Belum ada foto di album ini
          </h2>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-soft">
            {uploadHref
              ? "Jadilah yang pertama berbagi momen di acara ini!"
              : "Foto yang dibagikan tamu akan muncul di sini."}
          </p>
          {uploadHref && (
            <Link
              href={uploadHref}
              className={buttonVariants({
                size: "lg",
                className:
                  "mt-6 h-11 rounded-full bg-coral px-6 font-semibold text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink hover:bg-coral/90",
              })}
            >
              <Camera className="size-4" aria-hidden />
              Kirim foto pertama
            </Link>
          )}
        </div>
      </section>
    );
  }

  async function onDownload(photo: AlbumPhoto) {
    setDownloadingId(photo.id);
    try {
      await downloadPhoto(photo);
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 md:grid-cols-4">
        {items.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={`Buka foto${photo.guestName ? ` dari ${photo.guestName}` : ""}`}
              className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-paper-deep ring-1 ring-ink/10 transition-all outline-none hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] hover:ring-ink focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              {photo.thumbUrl ? (
                // Thumbnail 400px dari CDN R2.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.thumbUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              ) : (
                <ImageOff className="absolute inset-0 m-auto size-6 text-ink-soft/60" aria-hidden />
              )}
              {photo.guestName && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent px-2.5 pt-7 pb-2 text-left">
                  <span className="block truncate text-xs font-medium text-paper">{photo.guestName}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <div ref={setSentinel} aria-hidden />
      {loading && (
        <div className="flex items-center justify-center gap-2 py-4 text-sm font-medium text-ink-soft">
          <LoaderCircle className="size-4 animate-spin text-coral" aria-hidden />
          Memuat foto lainnya…
        </div>
      )}
      {error && (
        <Button
          variant="outline"
          size="lg"
          className="mx-auto h-11 rounded-full border-ink/15 bg-card px-5 font-semibold"
          onClick={loadMore}
        >
          <RotateCw className="size-4" aria-hidden />
          Gagal memuat. Coba lagi
        </Button>
      )}

      {openIndex !== null && (
        <Lightbox
          photos={items}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          onNearEnd={hasMore ? loadMore : undefined}
          footer={(photo) =>
            photo.downloadUrl ? (
              <div className="mx-auto max-w-md">
                <button
                  type="button"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-12 w-full rounded-full bg-paper text-base font-semibold text-ink shadow-lg hover:bg-white",
                  )}
                  disabled={downloadingId === photo.id}
                  onClick={() => onDownload(photo)}
                >
                  {downloadingId === photo.id ? (
                    <LoaderCircle className="animate-spin" aria-hidden />
                  ) : (
                    <Download aria-hidden />
                  )}
                  {downloadingId === photo.id ? "Menyiapkan foto…" : "Unduh foto"}
                </button>
              </div>
            ) : null
          }
        />
      )}
    </>
  );
}
