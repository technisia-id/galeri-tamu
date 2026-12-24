"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Polaroid, type SceneId } from "@/components/landing/scenes";
import { cn } from "@/lib/utils";

type Phase = "initial" | "closing" | "loading" | "opening" | "idle";

const CLOSE_MS = 420;
const INITIAL_HOLD_MS = 780;
const NAV_HOLD_MS = 320;
const OPEN_MS = 520;
const SAFETY_TIMEOUT_MS = 6000;

type MemoryCard = {
  scene: SceneId;
  caption: string;
  tape: string;
  className: string;
};

const TOP_MEMORIES: MemoryCard[] = [
  {
    scene: "pelaminan",
    caption: "akhirnya sah! — Rina",
    tape: "bg-coral/45 -rotate-6",
    className: "top-[10%] left-[4%] w-28 -rotate-11 sm:left-[7%] sm:w-36 md:w-40",
  },
  {
    scene: "geng",
    caption: "reuni geng SMA — Budi",
    tape: "bg-marigold/55 rotate-3",
    className: "hidden top-[14%] left-[27%] w-32 rotate-6 md:block lg:w-36",
  },
  {
    scene: "bunga",
    caption: "dari Tante Sari 🌸",
    tape: "bg-lagoon/40 -rotate-4",
    className: "hidden top-[12%] right-[26%] w-32 -rotate-5 md:block lg:w-36",
  },
  {
    scene: "selfie",
    caption: "wefie dulu~ — Sinta",
    tape: "bg-marigold/55 rotate-6",
    className: "top-[11%] right-[4%] w-28 rotate-10 sm:right-[7%] sm:w-36 md:w-40",
  },
];

const BOTTOM_MEMORIES: MemoryCard[] = [
  {
    scene: "kue",
    caption: "tiup lilinnya! — Dika",
    tape: "bg-marigold/55 rotate-4",
    className: "bottom-[12%] left-[4%] w-28 rotate-9 sm:left-[7%] sm:w-36 md:w-40",
  },
  {
    scene: "kembangapi",
    caption: "momen puncak ✨ — Leo",
    tape: "bg-coral/45 -rotate-5",
    className: "hidden bottom-[15%] left-[26%] w-32 -rotate-7 md:block lg:w-36",
  },
  {
    scene: "toga",
    caption: "lulus bareng! — Ayu",
    tape: "bg-lagoon/40 rotate-5",
    className: "hidden bottom-[14%] right-[27%] w-32 rotate-6 md:block lg:w-36",
  },
  {
    scene: "joget",
    caption: "om joget duluan — Fajar",
    tape: "bg-coral/45 -rotate-6",
    className: "bottom-[11%] right-[4%] w-28 -rotate-11 sm:right-[7%] sm:w-36 md:w-40",
  },
];

const GUEST_INITIALS = [
  { label: "R", bg: "bg-coral text-white" },
  { label: "B", bg: "bg-lagoon text-white" },
  { label: "S", bg: "bg-marigold text-ink" },
  { label: "D", bg: "bg-[#5b4bc4] text-white" },
  { label: "A", bg: "bg-ink text-paper" },
];

/**
 * Transisi buka-tutup layar (shutter atas-bawah) bernuansa kolase kenang-kenangan
 * polaroid dari banyak tamu, dengan animasi SVG loading Galeri Tamu di tengah.
 */
export function PageTransition() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("initial");
  const phaseRef = useRef<Phase>("initial");
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const setPhaseSafe = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  }, []);

  const openCurtain = useCallback(
    (holdMs: number) => {
      clearTimers();
      schedule(() => {
        setPhaseSafe("opening");
        schedule(() => {
          setPhaseSafe("idle");
        }, OPEN_MS);
      }, holdMs);
    },
    [clearTimers, schedule, setPhaseSafe],
  );

  // Buka layar saat halaman pertama selesai dimuat.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      schedule(() => setPhaseSafe("idle"), 0);
      return clearTimers;
    }
    openCurtain(INITIAL_HOLD_MS);
    return clearTimers;
  }, [clearTimers, openCurtain, schedule, setPhaseSafe]);

  // Cegat klik tautan internal agar layar menutup dulu sebelum pindah halaman.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const target = e.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      // Abaikan navigasi ke URL halaman yang sama (mis. anchor hash di halaman ini).
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const destination = `${url.pathname}${url.search}${url.hash}`;
      if (phaseRef.current === "closing" || phaseRef.current === "loading") return;

      clearTimers();
      setPhaseSafe("closing");

      schedule(() => {
        setPhaseSafe("loading");
        router.push(destination);

        // Pengaman agar layar tidak pernah macet tertutup bila navigasi dibatalkan.
        schedule(() => {
          if (phaseRef.current === "loading") {
            openCurtain(0);
          }
        }, SAFETY_TIMEOUT_MS);
      }, CLOSE_MS);
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [clearTimers, openCurtain, router, schedule, setPhaseSafe]);

  const handleRouteChanged = useCallback(() => {
    if (phaseRef.current === "loading" || phaseRef.current === "closing") {
      openCurtain(NAV_HOLD_MS);
    }
  }, [openCurtain]);

  const isClosed = phase === "initial" || phase === "closing" || phase === "loading";
  const isVisible = phase !== "idle";
  const showLoader = phase === "initial" || phase === "closing" || phase === "loading";

  return (
    <>
      <Suspense fallback={null}>
        <RouteChangeObserver onChange={handleRouteChanged} />
      </Suspense>

      <div
        aria-hidden={!isClosed}
        role={isClosed ? "status" : undefined}
        aria-label={isClosed ? "Memuat halaman…" : undefined}
        className={cn(
          "fixed inset-0 z-[100] overflow-hidden select-none",
          isVisible ? "visible" : "invisible",
          isClosed ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        {/* Panel atas: kolase kenang-kenangan bagian atas */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-paper transition-transform ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform",
            phase === "initial" ? "duration-0" : isClosed ? "duration-[420ms]" : "duration-[520ms]",
            isClosed ? "translate-y-0" : "-translate-y-full",
          )}
        >
          {/* Tekstur titik scrapbook + pendar warna hangat */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--color-paper-deep)_1.5px,transparent_1.5px)] [background-size:20px_20px]" />
          <div className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-marigold/25 blur-3xl" />
          <div className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-coral/15 blur-3xl" />

          {/* Polaroid tamu di panel atas */}
          {TOP_MEMORIES.map((item) => (
            <MemoryPolaroid key={item.caption} item={item} />
          ))}

          {/* Garis lipatan album di tepi bawah panel atas */}
          <div className="absolute inset-x-0 bottom-0 border-b border-dashed border-ink/15" />
        </div>

        {/* Panel bawah: kolase kenang-kenangan bagian bawah */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-paper transition-transform ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform",
            phase === "initial" ? "duration-0" : isClosed ? "duration-[420ms]" : "duration-[520ms]",
            isClosed ? "translate-y-0" : "translate-y-full",
          )}
        >
          {/* Tekstur titik scrapbook + pendar warna hangat */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--color-paper-deep)_1.5px,transparent_1.5px)] [background-size:20px_20px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-coral/15 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-24 size-72 rounded-full bg-lagoon/15 blur-3xl" />

          {/* Polaroid tamu di panel bawah */}
          {BOTTOM_MEMORIES.map((item) => (
            <MemoryPolaroid key={item.caption} item={item} />
          ))}

          {/* Garis lipatan album di tepi atas panel bawah */}
          <div className="absolute inset-x-0 top-0 border-t border-dashed border-ink/15" />
        </div>

        {/* Medali tengah: animasi SVG loading + aksen kebersamaan banyak tamu */}
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center px-4 transition-all duration-250 ease-out",
            phase === "closing" && "delay-150",
            showLoader ? "scale-100 opacity-100" : "scale-90 opacity-0",
          )}
        >
          <div className="flex flex-col items-center rounded-3xl bg-paper/92 px-7 py-5 shadow-[0_18px_50px_-20px_rgb(34_28_24/0.25)] ring-1 ring-ink/10 backdrop-blur-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/loading.svg"
              alt=""
              aria-hidden
              width={140}
              height={160}
              className="h-auto w-24 sm:w-28"
            />
            <div className="mt-2 flex items-center gap-2">
              <div className="flex -space-x-2" aria-hidden>
                {GUEST_INITIALS.map((g) => (
                  <span
                    key={g.label}
                    className={cn(
                      "grid size-6 place-items-center rounded-full text-[11px] font-bold ring-2 ring-paper",
                      g.bg,
                    )}
                  >
                    {g.label}
                  </span>
                ))}
              </div>
              <span className="font-hand text-lg leading-none font-semibold text-ink-soft">
                kenangan dari banyak sudut…
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function MemoryPolaroid({ item }: { item: MemoryCard }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute opacity-85", item.className)}>
      {/* Selotip washi di atas polaroid */}
      <span
        className={cn(
          "pointer-events-none absolute -top-2 left-1/2 z-10 h-4 w-11 -translate-x-1/2 rounded-[2px] backdrop-blur-[1px]",
          item.tape,
        )}
      />
      <Polaroid
        scene={item.scene}
        caption={item.caption}
        className="w-full text-[13px] ring-1 ring-ink/8 sm:text-[15px]"
      />
    </div>
  );
}

/** Memantau perubahan pathname/query di dalam Suspense agar aman dengan cacheComponents. */
function RouteChangeObserver({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams.toString()}`;
  const prevKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevKeyRef.current !== null && prevKeyRef.current !== key) {
      onChange();
    }
    prevKeyRef.current = key;
  }, [key, onChange]);

  return null;
}
