"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  CircleCheck,
  Download,
  RotateCcw,
  ShieldCheck,
  Signal,
  SignalLow,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PLAN_IDS, PLANS } from "@/lib/plans";
import { FauxPhoto, type SceneId } from "./scenes";

type TabId = "moderasi" | "sinyal" | "unduh";

const TABS: { id: TabId; label: string; icon: LucideIcon; title: string; desc: string }[] = [
  {
    id: "moderasi",
    label: "Saring foto",
    icon: ShieldCheck,
    title: "Anda yang pegang kendali.",
    desc: "Pakai mode manual, lalu setujui foto dari HP sebelum tampil di layar. Foto buram atau kurang pantas? Cukup sembunyikan.",
  },
  {
    id: "sinyal",
    label: "Sinyal lemah",
    icon: SignalLow,
    title: "Sinyal gedung jelek? Tetap terkirim.",
    desc: "Foto dikirim satu per satu dan diulang otomatis saat sinyal putus. Tamu tidak perlu mengulang dari awal.",
  },
  {
    id: "unduh",
    label: "Unduh album",
    icon: Download,
    title: "Semua foto, satu ketukan.",
    desc: "Setelah acara, unduh semua foto sekaligus dalam satu file ZIP. Kualitas terjaga, bukan hasil kompresi grup WA.",
  },
];

export function Playground() {
  const [tab, setTab] = useState<TabId>("moderasi");
  const active = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
      <div>
        <div
          role="tablist"
          aria-label="Pilih demo"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:px-0"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const selected = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex shrink-0 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-semibold transition-all lg:px-5 lg:py-4",
                  selected
                    ? "border-ink bg-white shadow-[4px_4px_0_0_var(--color-ink)]"
                    : "border-transparent bg-ink/5 text-ink-soft hover:bg-ink/10",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-xl transition-colors",
                    selected ? "bg-coral text-white" : "bg-white text-ink-soft",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {t.label}
              </button>
            );
          })}
        </div>
        <div key={active.id} className="mt-6 animate-fade">
          <h3 className="font-display text-3xl leading-tight font-semibold">{active.title}</h3>
          <p className="mt-3 text-lg leading-relaxed text-ink-soft">{active.desc}</p>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="relative min-h-[460px] overflow-hidden rounded-[2rem] border-2 border-ink bg-paper-deep p-5 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-8"
      >
        {tab === "moderasi" ? <ModerationDemo /> : tab === "sinyal" ? <SignalDemo /> : <DownloadDemo />}
      </div>
    </div>
  );
}

/* ---------------- Moderasi ---------------- */

const QUEUE: { scene: SceneId; guest: string; note?: string; blurry?: boolean }[] = [
  { scene: "geng", guest: "Gank SMA" },
  { scene: "makan", guest: "Om Hendra", note: "Agak buram, nih", blurry: true },
  { scene: "pelaminan", guest: "Tante Sari" },
  { scene: "joget", guest: "Sepupu Dimas" },
  { scene: "bunga", guest: "Bu RT" },
];

function ModerationDemo() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<{ i: number; dir: "show" | "hide" } | null>(null);
  const [shown, setShown] = useState<number[]>([]);
  const [hidden, setHidden] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  function decide(dir: "show" | "hide") {
    if (leaving || index >= QUEUE.length) return;
    const i = index;
    setLeaving({ i, dir });
    timer.current = window.setTimeout(() => {
      if (dir === "show") setShown((s) => [...s, i]);
      else setHidden((h) => h + 1);
      setIndex(i + 1);
      setLeaving(null);
    }, 380);
  }

  function reset() {
    setIndex(0);
    setShown([]);
    setHidden(0);
    setLeaving(null);
  }

  const done = index >= QUEUE.length;
  const visible = QUEUE.map((item, i) => ({ item, i }))
    .filter(({ i }) => i >= index && i < index + 3)
    .reverse();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between text-sm font-semibold">
        <span className="rounded-full bg-white px-3 py-1">
          Menunggu: {Math.max(0, QUEUE.length - index)}
        </span>
        <span className="text-ink-soft">Mode: manual</span>
      </div>

      <div className="relative mx-auto mt-6 h-[270px] w-[210px]">
        {done ? (
          <div className="absolute inset-0 grid animate-pop place-items-center rounded-2xl border-2 border-dashed border-ink/20 text-center">
            <div>
              <p className="text-4xl">🎉</p>
              <p className="mt-2 font-semibold">Semua foto sudah diperiksa</p>
              <button
                type="button"
                onClick={reset}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-coral underline-offset-4 hover:underline"
              >
                <RotateCcw className="size-4" /> Ulangi demo
              </button>
            </div>
          </div>
        ) : (
          visible.map(({ item, i }) => {
            const depth = i - index;
            const isLeaving = leaving?.i === i;
            const transform = isLeaving
              ? `translateX(${leaving.dir === "show" ? 140 : -140}%) rotate(${leaving.dir === "show" ? 18 : -18}deg)`
              : `translateY(${depth * 12}px) scale(${1 - depth * 0.05}) rotate(${depth === 0 ? 0 : depth % 2 ? 4 : -4}deg)`;
            return (
              <figure
                key={i}
                aria-hidden={depth !== 0}
                className="absolute inset-0 rounded-[4px] bg-white p-3 pb-0 shadow-[0_16px_30px_-14px_rgb(34_28_24/0.5)] transition-all duration-[380ms] ease-out"
                style={{ transform, opacity: isLeaving ? 0 : 1, zIndex: 10 - depth }}
              >
                <FauxPhoto
                  scene={item.scene}
                  className="aspect-square rounded-[2px]"
                  iconClassName={item.blurry ? "blur-[5px]" : undefined}
                />
                <figcaption className="py-3 text-center font-hand text-2xl leading-none">
                  dari {item.guest}
                </figcaption>
                {item.note && depth === 0 ? (
                  <span className="absolute -top-3 -right-4 rotate-6 rounded-full bg-marigold px-3 py-1 text-xs font-bold shadow">
                    {item.note}
                  </span>
                ) : null}
              </figure>
            );
          })
        )}
      </div>

      <div className="mt-8 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => decide("hide")}
          disabled={done}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-5 py-3 font-semibold transition hover:-translate-y-0.5 hover:bg-coral hover:text-white disabled:opacity-40"
        >
          <X className="size-5" /> Sembunyikan
        </button>
        <button
          type="button"
          onClick={() => decide("show")}
          disabled={done}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-lagoon px-5 py-3 font-semibold text-white transition hover:-translate-y-0.5 disabled:opacity-40"
        >
          <Check className="size-5" /> Tampilkan
        </button>
      </div>

      <div className="mt-6 rounded-2xl bg-ink p-3 text-paper">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="size-2 animate-live rounded-full bg-coral" /> Di layar acara
          </span>
          <span className="text-paper/60">Disembunyikan: {hidden}</span>
        </div>
        <div className="mt-2 flex h-12 gap-2">
          {shown.length === 0 ? (
            <p className="self-center text-xs text-paper/50">Foto yang Anda setujui muncul di sini.</p>
          ) : (
            shown.map((i) => (
              <FauxPhoto key={i} scene={QUEUE[i].scene} className="aspect-square h-full animate-pop rounded-md" />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Sinyal lemah ---------------- */

type SignalLevel = "kuat" | "lemah" | "putus";
type UploadStatus = "antre" | "mengirim" | "menunggu" | "ulang" | "selesai";
type Upload = {
  scene: SceneId;
  name: string;
  sizes: string;
  progress: number;
  status: UploadStatus;
  tries: number;
  hold: number;
};

const SIGNALS: { id: SignalLevel; label: string; icon: LucideIcon }[] = [
  { id: "kuat", label: "Kuat", icon: Signal },
  { id: "lemah", label: "Lemah", icon: SignalLow },
  { id: "putus", label: "Putus", icon: WifiOff },
];

const UPLOAD_FILES: { scene: SceneId; name: string; sizes: string }[] = [
  { scene: "pelaminan", name: "IMG_2041.jpg", sizes: "4,8 MB → 0,7 MB" },
  { scene: "geng", name: "IMG_2042.jpg", sizes: "5,1 MB → 0,8 MB" },
  { scene: "kue", name: "IMG_2045.jpg", sizes: "3,9 MB → 0,6 MB" },
  { scene: "selfie", name: "IMG_2050.jpg", sizes: "6,2 MB → 0,9 MB" },
  { scene: "bunga", name: "IMG_2051.jpg", sizes: "4,4 MB → 0,7 MB" },
];

function initialUploads(): Upload[] {
  return UPLOAD_FILES.map((u) => ({ ...u, progress: 0, status: "antre", tries: 0, hold: 0 }));
}

/** Satu langkah simulasi: maksimal 2 foto dikirim bersamaan, sisanya antre. */
function step(prev: Upload[], signal: SignalLevel, roll: number): Upload[] {
  let active = 0;
  let failedThisTick = false;
  return prev.map((u) => {
    if (u.status === "selesai" || active >= 2) return u;
    active++;
    if (u.hold > 0) return { ...u, hold: u.hold - 1 };
    if (signal === "putus") return { ...u, status: "menunggu" };
    if (signal === "lemah" && !failedThisTick && roll < 0.06 && u.progress > 25) {
      failedThisTick = true;
      return { ...u, status: "ulang", tries: u.tries + 1, hold: 6, progress: Math.max(0, u.progress - 30) };
    }
    const progress = Math.min(100, u.progress + (signal === "kuat" ? 9 + roll * 6 : 1.5 + roll * 3));
    return { ...u, progress, status: progress >= 100 ? "selesai" : "mengirim" };
  });
}

function statusText(u: Upload): string {
  switch (u.status) {
    case "antre":
      return "Antre";
    case "mengirim":
      return `${Math.round(u.progress)}%`;
    case "menunggu":
      return "Menunggu sinyal…";
    case "ulang":
      return `Mengulang otomatis (${u.tries})`;
    case "selesai":
      return "Terkirim";
  }
}

function SignalDemo() {
  const [signal, setSignal] = useState<SignalLevel>("lemah");
  const [uploads, setUploads] = useState<Upload[]>(initialUploads);
  const signalRef = useRef(signal);
  const done = uploads.every((u) => u.status === "selesai");

  useEffect(() => {
    signalRef.current = signal;
  }, [signal]);

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => {
      const roll = Math.random();
      setUploads((prev) => step(prev, signalRef.current, roll));
    }, 220);
    return () => window.clearInterval(id);
  }, [done]);

  const sent = uploads.filter((u) => u.status === "selesai").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">Coba ubah sinyal venue:</p>
        <div role="radiogroup" aria-label="Kekuatan sinyal" className="flex rounded-full bg-white p-1">
          {SIGNALS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={signal === s.id}
                onClick={() => setSignal(s.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
                  signal === s.id
                    ? s.id === "putus"
                      ? "bg-coral text-white"
                      : "bg-ink text-paper"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon className="size-4" />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-6 space-y-3">
        {uploads.map((u) => (
          <li key={u.name} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
            <FauxPhoto scene={u.scene} className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{u.name}</span>
                <span
                  className={cn(
                    "shrink-0 text-xs font-semibold",
                    u.status === "selesai" && "text-lagoon",
                    u.status === "ulang" && "text-coral",
                    u.status === "menunggu" && "text-[#b7791f]",
                    (u.status === "antre" || u.status === "mengirim") && "text-ink-soft",
                  )}
                >
                  {u.status === "selesai" ? <Check className="mr-1 inline size-3.5" strokeWidth={3} /> : null}
                  {statusText(u)}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-200",
                    u.status === "selesai"
                      ? "bg-lagoon"
                      : u.status === "ulang" || u.status === "menunggu"
                        ? "bg-marigold"
                        : "bg-coral",
                  )}
                  style={{ width: `${u.progress}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-ink-soft">Dikompres di HP: {u.sizes}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center justify-between text-sm" aria-live="polite">
        <span className="font-semibold">
          {sent} dari {uploads.length} foto terkirim
        </span>
        {done ? (
          <button
            type="button"
            onClick={() => setUploads(initialUploads())}
            className="inline-flex animate-pop items-center gap-1.5 font-semibold text-coral underline-offset-4 hover:underline"
          >
            <RotateCcw className="size-4" /> Ulangi
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Unduh album ---------------- */

const ALBUM: SceneId[] = [
  "pelaminan", "bunga", "geng", "makan", "kue", "selfie",
  "joget", "kembangapi", "pesta", "kado", "toga", "kantor",
];
const TOTAL = 248;
const ZIP_PLANS = PLAN_IDS.filter((id) => PLANS[id].zipDownload).map((id) => PLANS[id].name);

function DownloadDemo() {
  const [phase, setPhase] = useState<"idle" | "zipping" | "done">("idle");
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (phase !== "zipping") return;
    const id = window.setInterval(() => setDone((d) => Math.min(TOTAL, d + 7)), 45);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "zipping" || done < TOTAL) return;
    const id = window.setTimeout(() => setPhase("done"), 250);
    return () => window.clearTimeout(id);
  }, [phase, done]);

  return (
    <div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {ALBUM.map((scene, i) => (
          <div key={scene} className="relative">
            <FauxPhoto
              scene={scene}
              className={cn(
                "aspect-square rounded-xl transition-all duration-300",
                phase !== "idle" && done / TOTAL > i / ALBUM.length ? "ring-3 ring-lagoon" : "",
              )}
            />
            {i === ALBUM.length - 1 ? (
              <span className="absolute inset-0 grid place-items-center rounded-xl bg-ink/60 text-lg font-bold text-white">
                +{TOTAL - ALBUM.length + 1}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-6" aria-live="polite">
        {phase === "idle" ? (
          <button
            type="button"
            onClick={() => {
              setDone(0);
              setPhase("zipping");
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-coral px-5 py-4 text-lg font-semibold text-white shadow-[0_5px_0_0_var(--color-ink)] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-none"
          >
            <Download className="size-5" /> Unduh semua ({TOTAL} foto)
          </button>
        ) : phase === "zipping" ? (
          <div className="rounded-2xl bg-white p-4">
            <div className="flex justify-between text-sm font-semibold">
              <span>Menyusun ZIP di perangkat Anda…</span>
              <span className="tabular-nums">
                {done}/{TOTAL}
              </span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-lagoon transition-[width]"
                style={{ width: `${(done / TOTAL) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex animate-pop items-center gap-3 rounded-2xl bg-white p-4">
            <CircleCheck className="size-9 shrink-0 text-lagoon" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">album-rara-dimas.zip</p>
              <p className="text-sm text-ink-soft">{TOTAL} foto · siap disimpan</p>
            </div>
            <button
              type="button"
              onClick={() => setPhase("idle")}
              className="inline-flex items-center gap-1 text-sm font-semibold text-coral underline-offset-4 hover:underline"
            >
              <RotateCcw className="size-4" /> Ulangi
            </button>
          </div>
        )}
        <p className="mt-3 text-center text-xs text-ink-soft">
          Tersedia di paket {ZIP_PLANS.join(" & ")}.
        </p>
      </div>
    </div>
  );
}
