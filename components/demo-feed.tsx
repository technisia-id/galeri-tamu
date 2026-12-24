"use client";

import imageCompression from "browser-image-compression";
import {
  Bot,
  Camera,
  CheckCircle2,
  Heart,
  ImagePlus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { Lightbox } from "@/components/lightbox";
import { LoadingIcon, LoadingState } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DemoFeedPage, DemoPostItem } from "@/lib/demo";
import { cn } from "@/lib/utils";

const AUTHOR_STORAGE_KEY = "galeri-tamu:demo-author";

const AVATAR_TONES = [
  "bg-coral text-white",
  "bg-lagoon text-white",
  "bg-marigold text-ink",
  "bg-[#5b4bc4] text-white",
  "bg-ink text-paper",
] as const;

function avatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(iso));
}

type Feedback =
  | { tone: "success"; title: string; text: string }
  | { tone: "blocked"; title: string; text: string }
  | { tone: "error"; title: string; text: string };

export function DemoFeed({
  initialPage,
  initialTotal,
}: {
  initialPage: DemoFeedPage;
  initialTotal: number;
}) {
  const [posts, setPosts] = useState<DemoPostItem[]>(initialPage.items);
  const [nextCursor, setNextCursor] = useState<string | null>(initialPage.nextCursor);
  const [totalCount, setTotalCount] = useState(initialTotal);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // Composer state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [authorName, setAuthorName] = useState("");
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scanStage, setScanStage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem(AUTHOR_STORAGE_KEY);
      if (saved) {
        queueMicrotask(() => {
          if (active) setAuthorName(saved);
        });
      }
    } catch {
      // Abaikan jika storage tidak tersedia.
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function pickFile(file: File | null | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFeedback({
        tone: "error",
        title: "Format tidak didukung",
        text: "Hanya file gambar (JPG, PNG, WebP) yang dapat diunggah.",
      });
      return;
    }
    setFeedback(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    pickFile(e.target.files?.[0]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile || submitting) return;

    setSubmitting(true);
    setFeedback(null);
    setScanStage("Menyiapkan foto…");

    try {
      try {
        if (authorName.trim()) localStorage.setItem(AUTHOR_STORAGE_KEY, authorName.trim());
      } catch {
        // Abaikan.
      }

      // Kompres di browser agar upload cepat & hemat kuota.
      let uploadFile: File = selectedFile;
      try {
        uploadFile = await imageCompression(selectedFile, {
          maxSizeMB: 1.5,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        });
      } catch {
        // Pakai file asli jika kompresi browser gagal.
      }

      setScanStage("Bot Penjaga sedang memeriksa foto…");

      const body = new FormData();
      body.append("file", uploadFile, uploadFile.name || "photo.jpg");
      body.append("authorName", authorName.trim());
      body.append("caption", caption.trim());

      const res = await fetch("/api/demo/posts", { method: "POST", body });
      const data = (await res.json().catch(() => null)) as
        | { post?: DemoPostItem; error?: string; message?: string }
        | null;

      if (!res.ok) {
        if (res.status === 422 && data?.error === "moderation_rejected") {
          setFeedback({
            tone: "blocked",
            title: "Ditolak oleh Bot Penjaga Galeri",
            text: data.message ?? "Foto atau teks terdeteksi tidak pantas untuk galeri publik.",
          });
        } else {
          setFeedback({
            tone: "error",
            title: "Gagal mengunggah",
            text: data?.message ?? "Terjadi kesalahan saat mengunggah foto. Coba lagi.",
          });
        }
        return;
      }

      if (data?.post) {
        setPosts((prev) => [data.post!, ...prev]);
        setTotalCount((n) => n + 1);
      }
      clearFile();
      setCaption("");
      setFeedback({
        tone: "success",
        title: "Lolos filter Bot Penjaga ✓",
        text: "Foto Anda aman dan sudah tampil di feed publik!",
      });
    } catch {
      setFeedback({
        tone: "error",
        title: "Koneksi terputus",
        text: "Periksa koneksi internet Anda lalu coba kirim ulang.",
      });
    } finally {
      setSubmitting(false);
      setScanStage(null);
    }
  }

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/demo/posts");
      if (!res.ok) return;
      const data = (await res.json()) as DemoFeedPage;
      setPosts(data.items);
      setNextCursor(data.nextCursor);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/demo/posts?cursor=${encodeURIComponent(nextCursor)}`);
      if (!res.ok) return;
      const data = (await res.json()) as DemoFeedPage;
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...data.items.filter((p) => !seen.has(p.id))];
      });
      setNextCursor(data.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleToggleLike(postId: string) {
    // Optimistic update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likesCount: Math.max(0, p.likesCount + (p.likedByMe ? -1 : 1)),
            }
          : p,
      ),
    );
    try {
      const res = await fetch(`/api/demo/posts/${encodeURIComponent(postId)}/like`, { method: "POST" });
      if (!res.ok) return;
      const data = (await res.json()) as { liked: boolean; likesCount: number };
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likedByMe: data.liked, likesCount: data.likesCount } : p)),
      );
    } catch {
      // Biarkan atau perbaiki saat refresh berikutnya.
    }
  }

  const lightboxPhotos = posts.map((p) => ({
    id: p.id,
    displayUrl: p.displayUrl,
    thumbUrl: p.thumbUrl,
    guestName: p.authorName,
    width: p.width,
    height: p.height,
  }));

  return (
    <div className="flex flex-col gap-8">
      {/* Hero & Info Bot Penjaga */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-marigold/25 px-3 py-1 text-xs font-bold text-ink">
              <Sparkles className="size-3.5 text-coral" aria-hidden />
              Demo Sosial Publik
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lagoon/12 px-3 py-1 text-xs font-bold text-lagoon">
              <Bot className="size-3.5" aria-hidden />
              Bot Penjaga Galeri Aktif
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Bagikan momen ke <span className="italic text-coral">dinding publik</span>.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft sm:text-base">
            Siapa saja bisa langsung unggah foto tanpa login. Sebelum tampil,{" "}
            <strong className="font-semibold text-ink">Bot Penjaga Galeri</strong> otomatis memindai setiap gambar &
            teks untuk menolak konten senonoh atau tidak pantas.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-end">
          <span className="rounded-full bg-card px-3.5 py-2 text-xs font-semibold text-ink-soft ring-1 ring-ink/10">
            <strong className="font-bold text-ink tabular-nums">{totalCount.toLocaleString("id-ID")}</strong> foto
            publik
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-9 rounded-full border-ink/15 bg-card px-3.5"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} aria-hidden />
            Segarkan
          </Button>
        </div>
      </section>

      {/* Composer Unggah Foto */}
      <section className="rounded-3xl bg-card p-5 shadow-[0_14px_40px_-18px_rgb(34_28_24/0.18)] ring-1 ring-ink/10 sm:p-6">
        <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-[260px_1fr]">
          {/* Dropzone / Pratinjau Foto */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-colors",
              dragging
                ? "border-coral bg-coral/8"
                : previewUrl
                  ? "border-transparent bg-ink/5"
                  : "border-ink/15 bg-paper hover:border-coral/50",
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={submitting}
              className="sr-only"
              id="demo-photo-input"
            />

            {previewUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Pratinjau foto" className="size-full object-cover" />
                {!submitting && (
                  <button
                    type="button"
                    onClick={clearFile}
                    aria-label="Hapus foto pilihan"
                    className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-ink/80 text-paper shadow-md transition-colors hover:bg-destructive"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                )}
                {submitting && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper/85 px-4 text-center backdrop-blur-xs">
                    <LoadingIcon className="size-16" />
                    <p className="text-xs font-semibold text-ink">{scanStage ?? "Memeriksa…"}</p>
                  </div>
                )}
              </>
            ) : (
              <label
                htmlFor="demo-photo-input"
                className="flex size-full cursor-pointer flex-col items-center justify-center gap-2.5 p-5 text-center"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-marigold/25 text-ink">
                  <ImagePlus className="size-6" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-ink">Pilih atau tarik foto ke sini</span>
                <span className="text-xs text-ink-soft">JPG, PNG, WebP · maks 5 MB</span>
              </label>
            )}
          </div>

          {/* Input Nama, Caption & Tombol Kirim */}
          <div className="flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3.5">
              <div>
                <label htmlFor="demo-author" className="mb-1.5 block text-xs font-semibold text-ink-soft">
                  Nama Anda (opsional)
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft"
                    aria-hidden
                  />
                  <Input
                    id="demo-author"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    maxLength={60}
                    disabled={submitting}
                    placeholder="Mis. Rina, Budi, atau biarkan kosong (Anonim)"
                    className="h-11 rounded-xl bg-paper/70 pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="demo-caption" className="mb-1.5 block text-xs font-semibold text-ink-soft">
                  Cerita / caption singkat (opsional)
                </label>
                <textarea
                  id="demo-caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={280}
                  rows={3}
                  disabled={submitting}
                  placeholder="Tulis sesuatu tentang momen ini…"
                  className="w-full resize-none rounded-xl border border-input bg-paper/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-50"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-ink-soft">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="size-3.5 text-lagoon" aria-hidden />
                    Disaring otomatis oleh Bot Penjaga Galeri sebelum disimpan
                  </span>
                  <span className="tabular-nums">{caption.length}/280</span>
                </div>
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm",
                  feedback.tone === "success" && "bg-lagoon/12 text-lagoon ring-1 ring-lagoon/25",
                  feedback.tone === "blocked" && "bg-destructive/10 text-destructive ring-1 ring-destructive/25",
                  feedback.tone === "error" && "bg-marigold/20 text-ink ring-1 ring-marigold/40",
                )}
              >
                {feedback.tone === "success" ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                ) : (
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{feedback.title}</p>
                  <p className="mt-0.5 text-xs opacity-90">{feedback.text}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              {!previewUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting}
                  className="h-11 rounded-full border-ink/15 px-5"
                >
                  <Camera aria-hidden />
                  Pilih foto
                </Button>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={!selectedFile || submitting}
                className="h-11 rounded-full px-6"
              >
                {submitting ? <LoadingIcon className="size-5" /> : <Send className="size-4" aria-hidden />}
                {submitting ? (scanStage ?? "Memeriksa…") : "Bagikan ke Feed Publik"}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Grid Feed Publik */}
      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink/15 bg-card/60 px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-marigold/25 text-ink">
            <Camera className="size-7" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold">Belum ada foto di dinding publik</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">
            Jadilah orang pertama yang membagikan momen di sini. Foto langsung tampil setelah lolos Bot Penjaga!
          </p>
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-[0_10px_30px_-16px_rgb(34_28_24/0.16)] ring-1 ring-ink/10 transition-transform duration-200 hover:-translate-y-0.5"
            >
              {/* Header kartu ala sosmed */}
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                      avatarTone(post.authorName),
                    )}
                  >
                    {post.authorName.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{post.authorName}</p>
                    <p className="text-[11px] text-ink-soft">{formatRelativeTime(post.createdAt)}</p>
                  </div>
                </div>
                <span
                  title="Lolos pemeriksaan Bot Penjaga Galeri"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lagoon/10 px-2 py-0.5 text-[10px] font-bold text-lagoon"
                >
                  <ShieldCheck className="size-3" aria-hidden />
                  Aman
                </span>
              </div>

              {/* Foto */}
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-paper-deep focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                aria-label={`Lihat foto dari ${post.authorName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.thumbUrl}
                  alt={post.caption || `Foto oleh ${post.authorName}`}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>

              {/* Aksi & Caption */}
              <div className="flex flex-1 flex-col gap-2 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    aria-pressed={post.likedByMe}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
                      post.likedByMe
                        ? "bg-coral/12 text-coral"
                        : "bg-paper-deep/70 text-ink-soft hover:bg-coral/10 hover:text-coral",
                    )}
                  >
                    <Heart
                      className={cn("size-3.5", post.likedByMe && "fill-current")}
                      aria-hidden
                    />
                    <span className="tabular-nums">{post.likesCount}</span>
                  </button>
                </div>

                {post.caption && (
                  <p className="text-sm leading-relaxed break-words text-ink">
                    <span className="mr-1.5 font-semibold">{post.authorName}</span>
                    {post.caption}
                  </p>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {loadingMore && <LoadingState size="sm" label="Memuat foto lainnya…" />}

      {nextCursor && !loadingMore && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleLoadMore}
            className="h-11 rounded-full border-ink/15 bg-card px-6 font-semibold"
          >
            Muat foto lainnya
          </Button>
        </div>
      )}

      {openIndex !== null && (
        <Lightbox
          photos={lightboxPhotos}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </div>
  );
}
