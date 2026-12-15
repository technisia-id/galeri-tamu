"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, type ReactNode, type TouchEvent } from "react";

export type LightboxPhoto = {
  id: string;
  displayUrl: string | null;
  thumbUrl: string | null;
  guestName: string | null;
};

type Props<T extends LightboxPhoto> = {
  photos: T[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Dipanggil saat mendekati foto terakhir yang sudah dimuat (muat halaman berikutnya). */
  onNearEnd?: () => void;
  /** Aksi untuk foto yang sedang dibuka (tombol setujui, unduh, ...). */
  footer?: (photo: T) => ReactNode;
};

const SWIPE_MIN_PX = 50;

/** Foto ukuran display (1600px) layar penuh. Geser kiri/kanan di HP, panah/Escape di keyboard. */
export function Lightbox<T extends LightboxPhoto>({
  photos,
  index,
  onIndexChange,
  onClose,
  onNearEnd,
  footer,
}: Props<T>) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const photo = photos[index];
  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;

  const go = (next: number) => {
    if (next >= 0 && next < photos.length) onIndexChange(next);
  };

  // Kunci scroll halaman di belakang + fokus ke tombol tutup.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && index > 0) onIndexChange(index - 1);
      else if (e.key === "ArrowRight" && index < photos.length - 1) onIndexChange(index + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos.length, onClose, onIndexChange]);

  // Muat lebih dulu foto berikutnya/sebelumnya supaya geser terasa instan.
  useEffect(() => {
    for (const neighbor of [photos[index + 1], photos[index - 1]]) {
      if (neighbor?.displayUrl) new Image().src = neighbor.displayUrl;
    }
    if (index >= photos.length - 3) onNearEnd?.();
  }, [index, photos, onNearEnd]);

  if (!photo) return null;

  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    touchStart.current = t ? { x: t.clientX, y: t.clientY } : null;
  }

  function onTouchEnd(e: TouchEvent) {
    const start = touchStart.current;
    const t = e.changedTouches[0];
    touchStart.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy)) return;
    go(dx < 0 ? index + 1 : index - 1);
  }

  const src = photo.displayUrl ?? photo.thumbUrl;
  const navButton =
    "absolute top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md ring-1 ring-white/15 transition-colors hover:bg-white/25 sm:flex";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lihat foto"
      className="fixed inset-0 z-50 flex flex-col bg-[#140f1d]/96 text-white backdrop-blur-md"
    >
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-full bg-white/12 px-2.5 py-1 text-xs font-semibold tabular-nums text-white/90">
            {index + 1} / {photos.length}
          </span>
          {photo.guestName && (
            <p className="truncate text-sm font-medium text-white/90">Dari {photo.guestName}</p>
          )}
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          aria-label="Tutup"
        >
          <X className="size-5" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-2 select-none sm:px-16"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {src ? (
          // Dimuat langsung dari CDN R2 (bukan lewat server/next/image).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={photo.id}
            src={src}
            alt={photo.guestName ? `Foto dari ${photo.guestName}` : "Foto tamu"}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            draggable={false}
          />
        ) : (
          <p className="text-sm text-white/70">Gambar belum tersedia.</p>
        )}
        {hasPrev && (
          <button type="button" onClick={() => go(index - 1)} className={`${navButton} left-3`} aria-label="Sebelumnya">
            <ChevronLeft className="size-7" />
          </button>
        )}
        {hasNext && (
          <button type="button" onClick={() => go(index + 1)} className={`${navButton} right-3`} aria-label="Berikutnya">
            <ChevronRight className="size-7" />
          </button>
        )}
      </div>

      {footer && (
        <div className="shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer(photo)}</div>
      )}
    </div>
  );
}
