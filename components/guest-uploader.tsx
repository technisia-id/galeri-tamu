"use client";

import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Image as ImageIcon,
  Images,
  Plus,
  RotateCw,
  TriangleAlert,
  User,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type DragEvent } from "react";
import { LoadingIcon } from "@/components/loading";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UploadQueue, type QueueItem, type QueueSnapshot } from "@/lib/upload-queue";
import { GUEST_NAME_MAX } from "@/lib/upload-rules";
import { cn } from "@/lib/utils";

const NAME_STORAGE_KEY = "galeri-tamu:guest-name";
const EMPTY: QueueSnapshot = { items: [], blocked: null };

type Props = {
  slug: string;
  /** Moderasi manual: foto tampil setelah disetujui penyelenggara. */
  manualModeration: boolean;
  /** Tautan album publik bila diaktifkan penyelenggara (ditampilkan di layar sukses). */
  albumHref?: string;
};

export function GuestUploader({ slug, manualModeration, albumHref }: Props) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [queue] = useState(() => new UploadQueue({ slug }));
  const { items, blocked } = useSyncExternalStore(queue.subscribe, queue.getSnapshot, () => EMPTY);
  const [dragging, setDragging] = useState(false);

  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;
  const busy = items.length - done - failed > 0;
  const allSent = items.length > 0 && done === items.length;

  // Nama tamu diingat di perangkat. Input tidak dikontrol agar tidak ada beda render server/klien.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(NAME_STORAGE_KEY);
      if (stored && nameInputRef.current) nameInputRef.current.value = stored;
    } catch {
      // localStorage diblokir (mode privat): nama tidak diingat.
    }
  }, []);

  // Sinyal kembali: lanjutkan antrean.
  useEffect(() => {
    window.addEventListener("online", queue.resume);
    return () => window.removeEventListener("online", queue.resume);
  }, [queue]);

  // Peringatkan jika tamu menutup halaman saat foto masih dikirim.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function onNameChange(e: ChangeEvent<HTMLInputElement>) {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, e.target.value);
    } catch {
      // abaikan
    }
  }

  function addImageFiles(rawFiles: Iterable<File>) {
    const files = Array.from(rawFiles).filter((f) => f.type === "" || f.type.startsWith("image/"));
    if (files.length > 0) queue.add(files, nameInputRef.current?.value ?? "");
  }

  function onFiles(e: ChangeEvent<HTMLInputElement>) {
    addImageFiles(e.target.files ?? []);
    // Reset agar memilih file yang sama lagi tetap memicu change.
    e.target.value = "";
  }

  function onDragOver(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    if (!dragging) setDragging(true);
  }

  function onDragLeave(e: DragEvent<HTMLLabelElement>) {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    addImageFiles(e.dataTransfer.files);
  }

  if (allSent) {
    const previews = items
      .map((item) => item.previewUrl)
      .filter((url): url is string => url !== null)
      .slice(-3);

    return (
      <section
        aria-live="polite"
        className="relative overflow-hidden rounded-3xl bg-card p-6 text-center shadow-[0_12px_36px_-14px_rgb(34_28_24/0.16)] ring-1 ring-ink/10 sm:p-7"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-12 -right-12 size-40 rounded-full bg-marigold/25 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-14 -left-10 size-40 rounded-full bg-lagoon/15 blur-2xl"
        />

        <div className="relative flex flex-col items-center">
          {previews.length > 0 ? (
            <div className="relative mb-5 flex h-24 items-center justify-center">
              {previews.map((url, idx) => {
                const tilt =
                  previews.length === 1
                    ? "-rotate-2"
                    : previews.length === 2
                      ? idx === 0
                        ? "-rotate-6 -translate-x-3"
                        : "rotate-6 translate-x-3"
                      : idx === 0
                        ? "-rotate-10 -translate-x-7 translate-y-1"
                        : idx === 1
                          ? "z-10 -rotate-1"
                          : "rotate-10 translate-x-7 translate-y-1";
                return (
                  <div
                    key={url}
                    className={cn(
                      "animate-pop w-20 rounded-xl bg-white p-1 pb-2.5 shadow-md ring-1 ring-ink/15",
                      previews.length > 1 && "absolute",
                      tilt,
                    )}
                    style={{ animationDelay: `${idx * 70}ms` }}
                  >
                    {/* Object URL blob hasil kompresi lokal. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                  </div>
                );
              })}
              <span className="absolute -right-2 -bottom-1 z-20 grid size-9 place-items-center rounded-full bg-lagoon text-white shadow-[2px_2px_0_0_var(--color-ink)] ring-2 ring-card">
                <Check className="size-5 stroke-[2.5]" aria-hidden />
              </span>
            </div>
          ) : (
            <span className="animate-pop mb-4 grid size-14 -rotate-3 place-items-center rounded-2xl bg-lagoon text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink">
              <Check className="size-7 stroke-[2.5]" aria-hidden />
            </span>
          )}

          <p className="font-hand text-2xl leading-none font-semibold text-coral">Yeay, berhasil!</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink">Foto terkirim!</h2>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-soft">
            {done} foto{" "}
            {manualModeration
              ? "akan tampil di layar setelah disetujui penyelenggara."
              : "segera tampil di layar acara."}
          </p>

          <div className="mt-6 flex w-full flex-col gap-2.5">
            <Button
              type="button"
              size="lg"
              className="h-12 w-full rounded-full bg-coral text-base font-semibold text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink hover:bg-coral/90 active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_0_var(--color-ink)]"
              onClick={() => queue.clearDone()}
            >
              <Plus className="size-5" aria-hidden />
              Kirim foto lagi
            </Button>
            {albumHref && (
              <Link
                href={albumHref}
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "h-11 w-full rounded-full border-ink/15 bg-paper text-sm font-semibold hover:bg-paper-deep",
                })}
              >
                Lihat album foto acara
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }

  const totalProgress =
    items.length > 0
      ? items.reduce((sum, item) => {
          if (item.status === "done") return sum + 1;
          if (item.status === "uploading") return sum + 0.15 + item.progress * 0.75;
          if (item.status === "finishing") return sum + 0.95;
          if (item.status === "compressing") return sum + 0.1;
          return sum;
        }, 0) / items.length
      : 0;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-[0_10px_30px_-14px_rgb(34_28_24/0.14)] ring-1 ring-ink/10 sm:p-6">
        <div className="flex flex-col gap-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="guest-name" className="text-sm font-semibold text-ink">
              Nama kamu
            </Label>
            <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
              Opsional
            </span>
          </div>
          <div className="relative">
            <User
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft"
              aria-hidden
            />
            <Input
              id="guest-name"
              ref={nameInputRef}
              name="guestName"
              autoComplete="name"
              maxLength={GUEST_NAME_MAX}
              placeholder="Mis. Budi, teman SMA"
              onChange={onNameChange}
              className="h-12 rounded-2xl border-ink/15 bg-paper/70 pl-10 text-base placeholder:text-ink-soft/60 focus-visible:bg-white"
            />
          </div>
          <p className="text-xs text-ink-soft">Ditampilkan sebagai kredit kecil pada foto yang kamu kirim.</p>
        </div>

        {blocked ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl bg-destructive/10 px-4 py-3.5 text-left text-sm text-destructive ring-1 ring-destructive/20"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="leading-relaxed">{blocked}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <label
              className={cn(
                "group relative flex cursor-pointer items-center gap-3.5 rounded-2xl bg-coral px-4 py-3.5 text-left text-white shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink transition-all select-none",
                "hover:bg-coral/92 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--color-ink)]",
                "has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
              )}
            >
              <span className="grid size-11 shrink-0 -rotate-3 place-items-center rounded-xl bg-white/20 transition-transform group-hover:rotate-0">
                <Camera className="size-6" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base leading-tight font-bold">Ambil Foto</span>
                <span className="mt-0.5 block text-xs text-white/85">Buka kamera HP & langsung kirim</span>
              </span>
              <ArrowRight
                className="size-5 shrink-0 opacity-80 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onFiles} />
            </label>

            <label
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={cn(
                "group flex cursor-pointer items-center gap-3.5 rounded-2xl border-2 border-dashed px-4 py-3.5 text-left transition-all select-none",
                dragging
                  ? "border-coral bg-coral/10 ring-4 ring-coral/15"
                  : "border-ink/20 bg-paper/75 hover:border-coral hover:bg-coral/5",
                "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              )}
            >
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-xl bg-card text-ink ring-1 ring-ink/10 transition-colors",
                  dragging ? "bg-coral text-white ring-coral" : "group-hover:bg-coral/10 group-hover:text-coral",
                )}
              >
                <Images className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base leading-tight font-semibold text-ink">
                  {dragging ? "Lepaskan foto di sini" : "Pilih dari Galeri"}
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">
                  Bisa pilih banyak foto sekaligus
                </span>
              </span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={onFiles} />
            </label>

            <p className="pt-0.5 text-center text-xs text-ink-soft">
              Dengan mengunggah, kamu setuju fotomu ditampilkan di galeri acara ini.{" "}
              <Link
                href="/kebijakan-privasi"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink underline decoration-coral/60 underline-offset-2 hover:text-coral"
              >
                Kebijakan Privasi
              </Link>
            </p>
          </div>
        )}
      </section>

      {items.length > 0 && (
        <section
          aria-live="polite"
          className="flex flex-col gap-3.5 rounded-3xl bg-card p-5 text-left shadow-[0_10px_30px_-14px_rgb(34_28_24/0.12)] ring-1 ring-ink/10"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                {busy ? "Mengirim foto…" : failed > 0 ? "Sebagian foto gagal dikirim" : "Antrean foto"}
              </p>
              <p className="text-xs text-ink-soft tabular-nums">
                {done} dari {items.length} foto terkirim
              </p>
            </div>
            {failed > 0 && !blocked ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-full border-ink/15 bg-paper px-3.5 font-semibold"
                onClick={() => queue.retryAll()}
              >
                <RotateCw className="size-3.5" aria-hidden /> Coba lagi semua
              </Button>
            ) : (
              <span className="rounded-full bg-paper-deep px-2.5 py-1 text-xs font-bold text-ink tabular-nums">
                {Math.round(totalProgress * 100)}%
              </span>
            )}
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300",
                failed > 0 && !busy ? "bg-marigold" : "bg-coral",
              )}
              style={{ width: `${Math.max(4, Math.round(totalProgress * 100))}%` }}
            />
          </div>

          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <QueueRow key={item.id} item={item} onRetry={blocked ? undefined : () => queue.retry(item.id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function statusLabel(item: QueueItem): string {
  switch (item.status) {
    case "waiting":
      return "Menunggu giliran…";
    case "compressing":
      return "Mengoptimalkan foto…";
    case "uploading":
      return `Mengirim ${Math.round(item.progress * 100)}%`;
    case "finishing":
      return "Menyelesaikan…";
    case "retrying":
      return "Sinyal lemah, mencoba lagi…";
    case "offline":
      return "Menunggu sinyal kembali…";
    case "done":
      return "Terkirim";
    case "error":
      return item.error ?? "Gagal dikirim";
  }
}

function QueueRow({ item, onRetry }: { item: QueueItem; onRetry?: () => void }) {
  const showBar = item.status === "uploading" || item.status === "finishing";
  const active =
    item.status === "compressing" ||
    item.status === "uploading" ||
    item.status === "finishing" ||
    item.status === "retrying";

  const statusClass =
    item.status === "error"
      ? "text-destructive font-medium"
      : item.status === "done"
        ? "text-lagoon font-semibold"
        : item.status === "offline" || item.status === "retrying"
          ? "text-[#a8650a] font-medium"
          : "text-ink-soft";

  return (
    <li className="flex items-center gap-3 rounded-2xl bg-paper/80 p-2.5 ring-1 ring-ink/8">
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-paper-deep ring-1 ring-ink/8">
        {item.previewUrl ? (
          // Object URL blob hasil kompresi lokal; next/image tidak bisa mengoptimasinya.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.previewUrl} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="absolute inset-0 m-auto size-5 text-ink-soft/60" aria-hidden />
        )}

        {item.status === "done" && (
          <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-lagoon text-white shadow-sm">
            <Check className="size-3 stroke-[3]" aria-hidden />
          </span>
        )}
        {item.status === "error" && (
          <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-destructive text-white shadow-sm">
            <TriangleAlert className="size-3" aria-hidden />
          </span>
        )}
        {item.status === "offline" && (
          <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-marigold text-ink shadow-sm">
            <WifiOff className="size-3" aria-hidden />
          </span>
        )}
        {active && (
          <span className="absolute inset-0 grid place-items-center bg-paper/70">
            <LoadingIcon className="size-9" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{item.name || "Foto"}</p>
        <p className={cn("mt-0.5 text-xs", statusClass)}>{statusLabel(item)}</p>
        {showBar && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full bg-coral transition-[width]"
              style={{ width: `${Math.round(item.progress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {item.status === "error" && onRetry && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0 rounded-full border-ink/15 bg-card"
          onClick={onRetry}
          aria-label="Coba kirim lagi"
        >
          <RotateCw className="size-4" aria-hidden />
        </Button>
      )}
    </li>
  );
}
