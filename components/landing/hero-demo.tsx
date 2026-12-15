"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";
import { FauxPhoto, Polaroid, type SceneId } from "./scenes";

// Demo hero: HP tamu mengirim foto -> foto "terbang" ke layar acara dan langsung
// diprioritaskan di slideshow (sama dengan perilaku /e/[slug]/live).

const EVENTS = {
  nikah: {
    chip: "💍 Nikahan",
    title: "Nikahan Rara & Dimas",
    scenes: ["pelaminan", "bunga", "geng", "makan", "kembangapi", "selfie"],
    guests: ["Tante Sari", "Gank SMA", "Om Hendra", "Bu RT", "Sepupu Dimas"],
    startCount: 127,
  },
  wisuda: {
    chip: "🎓 Wisuda",
    title: "Wisuda Teknik 2026",
    scenes: ["toga", "bunga", "selfie", "geng", "pesta", "makan"],
    guests: ["Mama Ayu", "Kelas TI-B", "Pak Dosen", "Adik Nisa", "Anak kos"],
    startCount: 86,
  },
  kantor: {
    chip: "🏢 Kantor",
    title: "Gathering Akhir Tahun",
    scenes: ["kantor", "geng", "joget", "makan", "pesta", "selfie"],
    guests: ["Tim Finance", "Mbak HRD", "Divisi IT", "Pak Direktur", "Anak magang"],
    startCount: 203,
  },
  ultah: {
    chip: "🎂 Ultah",
    title: "Ultah ke-7 Kenzo",
    scenes: ["kue", "pesta", "kado", "selfie", "joget", "kembangapi"],
    guests: ["Bunda Lia", "Eyang Putri", "Teman TK", "Om Badut", "Tante Mira"],
    startCount: 42,
  },
} satisfies Record<
  string,
  { chip: string; title: string; scenes: SceneId[]; guests: string[]; startCount: number }
>;

type EventKind = keyof typeof EVENTS;
const KINDS = Object.keys(EVENTS) as EventKind[];

type Shot = { key: string; scene: SceneId; guest: string };
type Phase = "idle" | "sending" | "sent";

function seedShots(kind: EventKind): Shot[] {
  const e = EVENTS[kind];
  return e.scenes.slice(3).map((scene, i) => ({
    key: `${kind}-seed-${i}`,
    scene,
    guest: e.guests[(i + 2) % e.guests.length],
  }));
}

export function HeroDemo() {
  const [kind, setKind] = useState<EventKind>("nikah");
  const [shots, setShots] = useState<Shot[]>(() => seedShots("nikah"));
  const [current, setCurrent] = useState(0);
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [base, setBase] = useState(0);
  const [slot, setSlot] = useState(0);
  const [guestIdx, setGuestIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState<number>(EVENTS.nikah.startCount);
  const [flight, setFlight] = useState<{ key: number; scene: SceneId } | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [inView, setInView] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const seq = useRef(0);

  const event = EVENTS[kind];
  const gallery = [0, 1, 2].map((i) => event.scenes[(base + i) % event.scenes.length]);
  const guest = event.guests[guestIdx % event.guests.length];
  const shot = shots[current % shots.length];

  function clearTimers() {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current.length = 0;
  }

  function later(ms: number, fn: () => void) {
    timers.current.push(window.setTimeout(fn, ms));
  }

  function send() {
    if (phase !== "idle") return;
    const scene = gallery[slot];
    const from = guest;
    const sceneCount = event.scenes.length;
    const n = ++seq.current;
    setPhase("sending");
    setFlashKey(n);
    later(850, () => setFlight({ key: n, scene }));
    later(1500, () => {
      const key = `${kind}-new-${n}`;
      setShots((prev) => [{ key, scene, guest: from }, ...prev].slice(0, 8));
      setFreshKey(key);
      setCurrent(0);
      setCount((c) => c + 1);
      setPhase("sent");
    });
    later(3000, () => {
      setFlight(null);
      setFreshKey(null);
      setPhase("idle");
      setBase((b) => (b + 1) % sceneCount);
      setSlot(0);
      setGuestIdx((g) => g + 1);
    });
  }

  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  useEffect(() => {
    const list = timers.current;
    return () => {
      for (const t of list) window.clearTimeout(t);
    };
  }, []);

  // Jalankan demo hanya saat terlihat di layar.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Slideshow berputar sendiri.
  useEffect(() => {
    if (phase === "sent" || !inView) return;
    const id = window.setInterval(() => setCurrent((c) => (c + 1) % shots.length), 3200);
    return () => window.clearInterval(id);
  }, [shots.length, phase, inView]);

  // Tamu "otomatis" mengirim foto kalau pengunjung belum mencoba.
  useEffect(() => {
    if (phase !== "idle" || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => sendRef.current(), interacted ? 9000 : 3500);
    return () => window.clearTimeout(id);
  }, [phase, inView, interacted, kind]);

  function switchKind(next: EventKind) {
    if (next === kind) return;
    clearTimers();
    setInteracted(true);
    setKind(next);
    setShots(seedShots(next));
    setCurrent(0);
    setFreshKey(null);
    setBase(0);
    setSlot(0);
    setGuestIdx(0);
    setCount(EVENTS[next].startCount);
    setFlight(null);
    setPhase("idle");
  }

  function onSend() {
    setInteracted(true);
    send();
  }

  const status =
    phase === "sending"
      ? "Mengompres dan mengirim foto…"
      : phase === "sent"
        ? `Foto dari ${shot.guest} langsung tampil di layar.`
        : "Pilih foto di HP, lalu tekan kirim.";

  return (
    <div ref={rootRef}>
      <div role="radiogroup" aria-label="Contoh acara" className="mb-5 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={k === kind}
            onClick={() => switchKind(k)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition-all",
              k === kind
                ? "border-ink bg-ink text-paper shadow-[0_3px_0_0_var(--color-marigold)]"
                : "border-ink/15 bg-white/70 text-ink hover:-translate-y-0.5 hover:border-ink/40",
            )}
          >
            {EVENTS[k].chip}
          </button>
        ))}
      </div>

      <div className="@container relative aspect-[10/9] w-full sm:aspect-[5/4]">
        {/* Layar acara */}
        <div className="absolute top-0 right-0 w-[86%]">
          <div className="rounded-[2.4cqw] bg-ink p-[1.3cqw] shadow-[0_30px_60px_-25px_rgb(34_28_24/0.6)]">
            <div className="relative aspect-video overflow-hidden rounded-[1.4cqw] bg-night">
              <div key={`bg-${shot.key}`} className="absolute inset-0 animate-fade">
                <FauxPhoto scene={shot.scene} className="absolute inset-0 scale-125 opacity-60 blur-2xl" />
              </div>
              <div className="absolute inset-0 bg-night/35" />

              <div className="absolute inset-0 flex items-center justify-center pb-[2cqw]">
                <div
                  key={shot.key}
                  className={freshKey === shot.key ? "animate-photo-drop" : "animate-fade"}
                >
                  <div className="-rotate-2 bg-white p-[1.1cqw] pb-0 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)]">
                    <div className="size-[29cqw] overflow-hidden">
                      <FauxPhoto scene={shot.scene} className="size-full animate-kenburns" />
                    </div>
                    <p className="py-[0.8cqw] text-center font-hand text-[3.2cqw] leading-none text-ink">
                      dari {shot.guest}
                    </p>
                  </div>
                </div>
              </div>

              <span className="absolute top-[4%] left-[3%] flex items-center gap-[0.8cqw] rounded-full bg-black/45 px-[1.5cqw] py-[0.5cqw] text-[1.8cqw] font-bold tracking-wider text-white">
                <span className="size-[1.2cqw] animate-live rounded-full bg-coral" />
                LIVE
              </span>
              <span className="absolute top-[4%] right-[3%] rounded-full bg-black/45 px-[1.5cqw] py-[0.5cqw] text-[1.8cqw] font-semibold text-white tabular-nums">
                {count.toLocaleString("id-ID")} foto
              </span>
              <p className="absolute top-[4.5%] left-1/2 max-w-[50%] -translate-x-1/2 truncate font-display text-[2.2cqw] font-medium text-white/90 italic">
                {event.title}
              </p>
              <span className="absolute right-[3%] bottom-[4%] flex items-center gap-[0.8cqw] rounded-[1cqw] bg-white px-[1cqw] py-[0.6cqw] text-[1.5cqw] font-semibold text-ink">
                <QrCode className="size-[3cqw]" />
                Scan &amp; kirim foto
              </span>

              {phase === "sent" ? (
                <span className="absolute top-[14%] left-1/2 -translate-x-1/2">
                  <span className="block animate-pop rounded-full bg-marigold px-[2cqw] py-[0.7cqw] text-[1.9cqw] font-bold whitespace-nowrap text-ink shadow-lg">
                    ✨ Foto baru masuk!
                  </span>
                </span>
              ) : null}
            </div>
          </div>
          <div className="mx-auto h-[3cqw] w-[12%] bg-linear-to-b from-ink to-ink/70" />
          <div className="mx-auto h-[1.2cqw] w-[28%] rounded-full bg-ink/80" />
        </div>

        {/* HP tamu */}
        <div className="absolute bottom-0 left-0 w-[37%] sm:w-[34%]">
          <div className="animate-float">
            <div className="-rotate-[5deg] rounded-[5cqw] bg-ink p-[1.2cqw] shadow-[0_30px_50px_-20px_rgb(34_28_24/0.7)]">
              <div className="relative flex aspect-[9/18] flex-col overflow-hidden rounded-[4cqw] bg-paper">
                <div className="mx-auto mt-[1.2cqw] h-[1.4cqw] w-[9cqw] rounded-full bg-ink" />
                <div className="px-[2.4cqw] pt-[2cqw]">
                  <p className="text-[1.5cqw] font-bold tracking-widest text-coral uppercase">
                    Galeri Tamu
                  </p>
                  <p className="mt-[0.4cqw] font-display text-[2.6cqw] leading-tight font-semibold">
                    {event.title}
                  </p>
                  <p className="mt-[1cqw] truncate text-[1.8cqw] text-ink-soft">Halo, {guest} 👋</p>
                </div>

                <div className="mt-[1.6cqw] grid grid-cols-3 gap-[1cqw] px-[2.4cqw]">
                  {gallery.map((scene, i) => (
                    <button
                      key={`${base}-${i}`}
                      type="button"
                      aria-label={`Pilih foto ${i + 1}`}
                      aria-pressed={i === slot}
                      onClick={() => {
                        setInteracted(true);
                        setSlot(i);
                      }}
                      className={cn(
                        "relative overflow-hidden rounded-[1cqw] transition-all",
                        i === slot
                          ? "ring-[0.5cqw] ring-coral ring-offset-[0.3cqw] ring-offset-paper"
                          : "opacity-70 hover:opacity-100",
                      )}
                    >
                      <FauxPhoto scene={scene} className="aspect-square" />
                      {i === slot ? (
                        <span className="absolute top-[6%] right-[6%] grid size-[2.6cqw] place-items-center rounded-full bg-coral text-white">
                          <Check className="size-[1.8cqw]" strokeWidth={3} />
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
                <p className="mt-[1.2cqw] px-[2.4cqw] text-[1.5cqw] text-ink-soft">
                  1 foto dipilih · dikompres otomatis
                </p>
                <div className="mt-[2cqw] px-[2.4cqw]">
                  <p className="text-[1.5cqw] font-semibold">Nama (boleh kosong)</p>
                  <p className="mt-[0.6cqw] truncate rounded-[1cqw] border border-ink/15 bg-white px-[1.4cqw] py-[1cqw] text-[1.8cqw]">
                    {guest}
                  </p>
                </div>

                <div className="mt-auto px-[2.4cqw] pb-[3cqw]">
                  <button
                    type="button"
                    onClick={onSend}
                    disabled={phase !== "idle"}
                    className={cn(
                      "relative w-full overflow-hidden rounded-[1.6cqw] py-[1.7cqw] text-[2.1cqw] font-bold text-white transition-colors",
                      phase === "sent" ? "bg-lagoon" : "bg-coral",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0 left-0 bg-white/25",
                        phase === "sending"
                          ? "w-full transition-[width] duration-[1300ms] ease-out"
                          : phase === "sent"
                            ? "w-full"
                            : "w-0",
                      )}
                    />
                    <span className="relative">
                      {phase === "sending" ? "Mengirim…" : phase === "sent" ? "Terkirim ✓" : "Kirim ke layar"}
                    </span>
                  </button>
                </div>

                {phase === "sending" ? (
                  <span key={flashKey} aria-hidden className="absolute inset-0 animate-flash bg-white" />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {!interacted ? (
          <p
            aria-hidden
            className="pointer-events-none absolute bottom-[3%] left-[40%] flex -rotate-6 items-center gap-[1cqw] font-hand text-[4cqw] leading-none text-coral"
          >
            <svg viewBox="0 0 40 20" className="h-[3cqw] w-[6cqw]" fill="none">
              <path
                d="M38 4C26 2 14 6 4 14m0 0 7-1m-7 1 2-7"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            coba tekan!
          </p>
        ) : null}

        {flight ? (
          <div key={flight.key} aria-hidden className="pointer-events-none absolute z-30 w-[13%] animate-fly">
            <Polaroid scene={flight.scene} />
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
        <button
          type="button"
          onClick={onSend}
          disabled={phase !== "idle"}
          className="inline-flex items-center gap-2.5 rounded-full bg-ink px-6 py-3.5 text-base font-semibold text-paper shadow-[0_5px_0_0_var(--color-coral)] transition-all hover:-translate-y-0.5 active:translate-y-1 active:shadow-none disabled:translate-y-0 disabled:opacity-60"
        >
          <Camera className="size-5" />
          Kirim foto sebagai {guest}
        </button>
        <p aria-live="polite" className="text-sm text-ink-soft">
          {status}
        </p>
      </div>
    </div>
  );
}
