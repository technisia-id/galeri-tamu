"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, TriangleAlert, X } from "lucide-react";
import { removeEventCover } from "@/app/(dashboard)/events/cover-actions";
import { DateTile, EventCoverBackdrop } from "@/components/dashboard/brand";
import { LoadingIcon } from "@/components/loading";
import { uploadEventCover, type CoverUploadStage } from "@/lib/cover-upload";
import { cn } from "@/lib/utils";

type Props = {
  eventId: string;
  eventDate: string;
  initialCoverUrl: string | null;
};

/**
 * Banner hero di halaman detail event (/events/[id]).
 * Menampilkan foto banner (atau gradasi bawaan) + tombol cepat untuk pasang, ganti, atau hapus banner.
 */
export function EventHeroCover({ eventId, eventDate, initialCoverUrl }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [override, setOverride] = useState<{ base: string | null; url: string | null } | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const savedCoverUrl = override && override.base === initialCoverUrl ? override.url : initialCoverUrl;
  const displayedUrl = localPreview ?? savedCoverUrl;

  function stageLabel(stage: CoverUploadStage, progress: number): string {
    if (stage === "compressing") return "Mengecilkan foto…";
    if (stage === "uploading") return progress > 0 ? `Mengunggah ${Math.round(progress * 100)}%…` : "Mengunggah…";
    return "Menyimpan…";
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;

    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }

    setError(null);
    setConfirmRemove(false);
    const preview = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });

    setBusy(true);
    let currentStage: CoverUploadStage = "compressing";
    setStatusText(stageLabel(currentStage, 0));

    const res = await uploadEventCover(eventId, file, {
      onStage: (stage) => {
        currentStage = stage;
        setStatusText(stageLabel(stage, 0));
      },
      onProgress: (p) => {
        if (currentStage === "uploading") setStatusText(stageLabel("uploading", p));
      },
    });

    setBusy(false);
    setStatusText(null);

    if (!res.ok) {
      setError(res.message);
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    setOverride({ base: initialCoverUrl, url: res.coverUrl ?? preview });
    if (res.coverUrl) {
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
    router.refresh();
  }

  async function handleRemove() {
    if (busy) return;
    setError(null);
    setConfirmRemove(false);
    setBusy(true);
    setStatusText("Menghapus banner…");

    try {
      const res = await removeEventCover({ eventId });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setOverride({ base: initialCoverUrl, url: null });
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      router.refresh();
    } catch {
      setError("Gagal menghapus banner. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
      setStatusText(null);
    }
  }

  return (
    <div>
      <div className={cn("relative transition-[height]", displayedUrl ? "h-44 sm:h-56" : "h-32 sm:h-40")}>
        <EventCoverBackdrop eventId={eventId} coverUrl={displayedUrl} />
        <DateTile date={eventDate} className="absolute -bottom-6 left-5 z-10 sm:left-8" />

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Pilih foto banner acara"
        />

        <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center justify-end gap-1.5 sm:top-4 sm:right-4">
          {busy ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-semibold text-paper backdrop-blur-md"
            >
              <LoadingIcon className="size-5" />
              {statusText ?? "Memproses…"}
            </span>
          ) : confirmRemove ? (
            <div className="flex items-center gap-1 rounded-full bg-ink/85 p-1 pl-3 text-xs font-semibold text-paper backdrop-blur-md">
              <span>Hapus banner?</span>
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-full bg-destructive px-2.5 py-1 text-white transition-colors hover:bg-destructive/90"
              >
                Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="rounded-full px-2 py-1 text-paper/80 transition-colors hover:bg-white/15 hover:text-white"
              >
                Batal
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-paper/92 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm ring-1 ring-ink/15 backdrop-blur-md transition-all hover:bg-white"
              >
                <ImagePlus className="size-3.5" aria-hidden />
                {displayedUrl ? "Ganti banner" : "Tambah banner"}
              </button>
              {displayedUrl && (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  aria-label="Hapus banner"
                  title="Hapus banner"
                  className="grid size-8 place-items-center rounded-full bg-ink/65 text-paper backdrop-blur-md transition-colors hover:bg-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mx-5 mt-9 flex items-start justify-between gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive sm:mx-8"
        >
          <span className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Tutup pesan"
            className="shrink-0 rounded p-0.5 hover:bg-destructive/15"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
