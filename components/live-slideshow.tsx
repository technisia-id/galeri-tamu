"use client";

import { useEffect, useRef, useState } from "react";
import {
  FEED_POLL_MS,
  PRELOAD_COUNT,
  SlideQueue,
  type FeedPhoto,
  type FeedResponse,
  type LiveSettings,
} from "@/lib/slideshow";
import { cn } from "@/lib/utils";

type Props = {
  slug: string;
  eventName: string;
  coverUrl?: string | null;
  qrDataUrl: string;
  initialSettings: LiveSettings;
};

type Layers = [FeedPhoto | null, FeedPhoto | null];

type LoadState =
  | { status: "loading"; since: number }
  | { status: "ready" }
  | { status: "error"; at: number; count: number };

/** Lama crossfade antar foto. */
const FADE_MS = 1_000;
/** Foto berikutnya belum selesai dimuat: tunggu sebentar lalu cek lagi. */
const WAIT_RETRY_MS = 500;
/** Lebih lama dari ini masih dimuat (sinyal lemah): lewati dulu, putar foto lain. */
const LOAD_WAIT_MS = 12_000;
/** Foto yang gagal dimuat dicoba lagi setelah jeda ini. */
const ERROR_RETRY_MS = 60_000;
/** Gagal dimuat sekian kali saat online (mis. foto dihapus) → dibuang dari antrean. */
const MAX_LOAD_ERRORS = 3;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_POLL_BACKOFF_MS = 15_000;
const CURSOR_IDLE_MS = 3_000;

/**
 * Live slideshow layar penuh. Polling dan pergantian foto berjalan di satu efek:
 * - polling feed tiap 4 detik; saat awal, halaman feed diminta beruntun sampai habis
 *   (foto lama), setelah itu foto yang datang dianggap baru dan diputar lebih dulu;
 * - 3 foto berikutnya di-preload (decode) sebelum tampil, jadi tidak ada layar kosong;
 * - dua layer <img> bergantian untuk crossfade; layer ditukar setelah gambar baru termuat;
 * - jaringan putus: polling melambat, slideshow terus memutar foto yang sudah termuat
 *   (cache browser), foto yang belum termuat dilewati.
 */
export function LiveSlideshow({ slug, eventName, coverUrl = null, qrDataUrl, initialSettings }: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [layers, setLayers] = useState<Layers>([null, null]);
  const [front, setFront] = useState<0 | 1>(0);
  const [empty, setEmpty] = useState(false);
  const [idle, setIdle] = useState(false);

  const intervalRef = useRef(initialSettings.intervalSeconds);
  const layersRef = useRef<Layers>([null, null]);
  const frontRef = useRef<0 | 1>(0);
  /** Foto yang sedang dimasukkan ke layer belakang; layer ditukar saat gambarnya selesai dimuat. */
  const pendingRef = useRef<string | null>(null);

  useEffect(() => {
    intervalRef.current = settings.intervalSeconds;
  }, [settings.intervalSeconds]);

  useEffect(() => {
    const queue = new SlideQueue<FeedPhoto>();
    const loads = new Map<string, LoadState>();
    let cursor: string | null = null;
    let caughtUp = false;
    let failures = 0;
    let currentId: string | null = null;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let slideTimer: ReturnType<typeof setTimeout> | undefined;

    function setBothLayers(next: Layers) {
      layersRef.current = next;
      setLayers(next);
    }

    function bringToFront(index: 0 | 1) {
      pendingRef.current = null;
      frontRef.current = index;
      setFront(index);
    }

    function preload(photo: FeedPhoto): LoadState {
      const state = loads.get(photo.id);
      if (state && (state.status !== "error" || Date.now() - state.at < ERROR_RETRY_MS)) return state;
      const loading: LoadState = { status: "loading", since: Date.now() };
      loads.set(photo.id, loading);
      const img = new Image();
      img.decoding = "async";
      img.src = photo.url;
      img.decode().then(
        () => loads.set(photo.id, { status: "ready" }),
        () => {
          const count = (state?.status === "error" ? state.count : 0) + 1;
          loads.set(photo.id, { status: "error", at: Date.now(), count });
          // Gagal berulang padahal online: kemungkinan foto sudah dihapus.
          if (count >= MAX_LOAD_ERRORS && navigator.onLine) queue.remove([photo.id]);
        },
      );
      return loading;
    }

    function preloadUpcoming() {
      for (const photo of queue.peek(PRELOAD_COUNT)) preload(photo);
    }

    function show(photo: FeedPhoto) {
      currentId = photo.id;
      const back = frontRef.current === 0 ? 1 : 0;
      // Foto sudah ada di layer belakang (mis. hanya 2 foto bergantian): tidak ada event load baru.
      if (layersRef.current[back]?.id === photo.id) {
        bringToFront(back);
        return;
      }
      pendingRef.current = photo.id;
      const next: Layers = [...layersRef.current];
      next[back] = photo;
      setBothLayers(next);
    }

    /** Tampilkan foto berikutnya yang siap. false = belum ada yang bisa ditampilkan. */
    function showNext(): boolean {
      for (let attempt = 0; attempt <= queue.size; attempt++) {
        const next = queue.next();
        if (!next) return false;
        const state = preload(next.item);
        if (state.status === "ready") {
          if (next.item.id !== currentId) show(next.item);
          preloadUpcoming();
          return true;
        }
        if (state.status === "loading" && Date.now() - state.since < LOAD_WAIT_MS) {
          queue.putBack(next.item, next.fresh);
          return false;
        }
        // Gagal / terlalu lama: lewati untuk sekarang; foto tetap di antrean untuk putaran berikutnya.
      }
      return false;
    }

    function scheduleSlide(ms: number) {
      clearTimeout(slideTimer);
      slideTimer = setTimeout(() => {
        const shown = showNext();
        scheduleSlide(shown ? intervalRef.current * 1000 : WAIT_RETRY_MS);
      }, ms);
    }

    async function poll() {
      let delay = FEED_POLL_MS;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      try {
        const query = cursor ? `?after=${encodeURIComponent(cursor)}` : "";
        const res = await fetch(`/api/events/${encodeURIComponent(slug)}/feed${query}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`feed ${res.status}`);
        const data = (await res.json()) as FeedResponse;
        if (cancelled) return;

        queue.remove(data.hiddenIds);
        // Selama mengejar foto lama (awal), foto tidak diprioritaskan.
        queue.add(data.items, caughtUp);
        cursor = data.cursor;
        if (data.hasMore) delay = 0;
        else caughtUp = true;
        failures = 0;

        setSettings((prev) =>
          prev.intervalSeconds === data.settings.intervalSeconds &&
          prev.showGuestName === data.settings.showGuestName &&
          prev.watermark === data.settings.watermark
            ? prev
            : data.settings,
        );
        setEmpty(queue.size === 0);

        if (queue.size === 0) {
          // Semua foto disembunyikan: kosongkan layar.
          currentId = null;
          pendingRef.current = null;
          setBothLayers([null, null]);
        } else if (currentId === null || data.hiddenIds.includes(currentId)) {
          // Foto pertama datang, atau foto yang sedang tampil baru disembunyikan: ganti sekarang.
          scheduleSlide(0);
        }
        preloadUpcoming();
      } catch {
        if (cancelled) return;
        // Sinyal putus: slideshow tetap jalan dengan foto yang sudah ada, polling melambat.
        failures += 1;
        delay = Math.min(FEED_POLL_MS * (failures + 1), MAX_POLL_BACKOFF_MS);
      } finally {
        clearTimeout(timeout);
      }
      if (!cancelled) pollTimer = setTimeout(poll, delay);
    }

    void poll();
    return () => {
      cancelled = true;
      clearTimeout(pollTimer);
      clearTimeout(slideTimer);
    };
  }, [slug]);

  // Wake Lock: layar laptop/TV tidak tidur selama slideshow terbuka. Lock dilepas browser saat
  // tab tidak terlihat, jadi diminta ulang saat tab terlihat lagi.
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;

    async function request() {
      if (document.visibilityState !== "visible" || (sentinel && !sentinel.released)) return;
      try {
        sentinel = await navigator.wakeLock.request("screen");
        if (disposed) void sentinel.release();
      } catch {
        // Ditolak (mis. mode hemat baterai / bukan HTTPS): slideshow tetap jalan.
      }
    }

    void request();
    document.addEventListener("visibilitychange", request);
    // Beberapa browser baru mengizinkan setelah ada interaksi: coba lagi saat layar diklik.
    document.addEventListener("pointerdown", request);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", request);
      document.removeEventListener("pointerdown", request);
      void sentinel?.release().catch(() => {});
    };
  }, []);

  // Sembunyikan kursor mouse jika diam; tombol "f" = layar penuh.
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), CURSOR_IDLE_MS);
    function onMove() {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), CURSOR_IDLE_MS);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  /** Gambar baru di layer belakang sudah termuat: crossfade ke layer itu. */
  function handleLoaded(index: 0 | 1, photoId: string) {
    if (pendingRef.current !== photoId) return;
    pendingRef.current = null;
    frontRef.current = index;
    setFront(index);
  }

  return (
    // Klik di mana saja = layar penuh (Fullscreen API mewajibkan gestur user).
    <div
      className={cn(
        "absolute inset-0 bg-[radial-gradient(circle_at_center,#2d2144_0%,#151021_75%,#0d0915_100%)] select-none",
        idle && "cursor-none",
      )}
      onClick={toggleFullscreen}
    >
      {layers.map((photo, i) => {
        const index = i === 0 ? 0 : 1;
        if (!photo) return null;
        return (
          <figure
            key={index}
            aria-hidden={front !== index}
            className="absolute inset-0 m-0 transition-opacity ease-in-out"
            style={{ opacity: front === index ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
          >
            {/* Gambar langsung dari CDN R2 (sudah di-preload), bukan lewat server/next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={photo.guestName ? `Foto dari ${photo.guestName}` : "Foto tamu"}
              decoding="async"
              draggable={false}
              onLoad={() => handleLoaded(index, photo.id)}
              className="h-full w-full object-contain"
            />
            {settings.showGuestName && photo.guestName && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-[3vw] pt-[10vh] pb-[3.5vh] pr-[18vw]">
                <span className="inline-flex max-w-full items-center gap-2.5 rounded-full bg-night/75 px-[1.4vw] py-[0.7vh] text-[clamp(1rem,2.1vw,2.1rem)] font-medium text-paper shadow-lg backdrop-blur-md ring-1 ring-white/15">
                  <span className="size-[clamp(0.5rem,0.7vw,0.8rem)] shrink-0 rounded-full bg-coral" aria-hidden />
                  <span className="truncate font-display">Dari {photo.guestName}</span>
                </span>
              </figcaption>
            )}
          </figure>
        );
      })}

      {empty && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-[8vw] text-center">
          {coverUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 size-full object-cover opacity-30 blur-[2px] scale-105"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night/70 via-night/55 to-night/85"
              />
            </>
          )}
          <div
            aria-hidden
            className="pointer-events-none absolute size-[34vw] rounded-full bg-coral/20 blur-[100px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute translate-x-[14vw] -translate-y-[8vh] size-[28vw] rounded-full bg-marigold/15 blur-[90px]"
          />
          <span className="relative inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-[clamp(0.75rem,1.1vw,1.1rem)] font-semibold tracking-wide text-paper/90 ring-1 ring-white/15">
            <span className="size-2 animate-live rounded-full bg-coral" aria-hidden />
            LIVE GALERI
          </span>
          <h1 className="relative max-w-4xl font-display text-[clamp(2rem,5.5vw,4.75rem)] leading-tight font-semibold tracking-tight break-words text-paper">
            {eventName}
          </h1>
          <p className="relative max-w-2xl text-[clamp(1rem,2vw,1.85rem)] text-paper/75">
            Belum ada foto. Scan QR di pojok kanan bawah untuk mengirim foto pertama!
          </p>
        </div>
      )}

      {settings.watermark && (
        <p className="absolute top-[2.5vh] left-[2.5vw] inline-flex items-center gap-2 rounded-full bg-night/65 px-3.5 py-1.5 text-[clamp(0.7rem,1vw,0.95rem)] font-medium text-paper/85 backdrop-blur-md ring-1 ring-white/12">
          <span className="size-2 rounded-full bg-coral" aria-hidden />
          Galeri Tamu
        </p>
      )}

      <div className="absolute right-[2.5vw] bottom-[3vh] flex w-[clamp(7.5rem,11.5vw,12.5rem)] flex-col items-center gap-1.5 rounded-2xl bg-paper p-2.5 text-center text-ink shadow-2xl ring-2 ring-white/25">
        <p className="font-hand text-[clamp(0.85rem,1.2vw,1.3rem)] leading-none font-semibold text-coral">
          Scan & kirim foto!
        </p>
        {/* QR data URL dibuat di server. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="QR code untuk mengirim foto" className="aspect-square w-full rounded-lg bg-white" />
      </div>
    </div>
  );
}

function toggleFullscreen() {
  // iPhone Safari tidak punya Fullscreen API untuk elemen biasa.
  if (!document.fullscreenEnabled) return;
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen().catch(() => {});
}
