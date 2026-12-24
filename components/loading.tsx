import { cn } from "@/lib/utils";

const ANIMATION_SIZES = {
  sm: "w-14",
  md: "w-24",
  lg: "w-28",
} as const;

/**
 * Animasi loading Galeri Tamu (kamera menjepret foto + 3 titik).
 * Dirender lewat <img> agar <style> & @keyframes di dalam SVG terisolasi
 * dan tidak bentrok dengan animasi CSS aplikasi.
 */
export function LoadingState({
  label = "Memuat…",
  size = "md",
  tone = "light",
  className,
}: {
  label?: string;
  size?: keyof typeof ANIMATION_SIZES;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "flex flex-col items-center justify-center gap-2 text-center",
        size === "sm" ? "py-4" : "py-14",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/loading.svg"
        alt=""
        aria-hidden
        width={140}
        height={160}
        className={cn("h-auto select-none", ANIMATION_SIZES[size])}
      />
      {label && (
        <p className={cn("text-sm font-medium", tone === "dark" ? "text-paper/80" : "text-ink-soft")}>
          {label}
        </p>
      )}
    </div>
  );
}

/** Versi ringkas animasi loading untuk tombol, badge status, dan overlay kartu. */
export function LoadingIcon({ className }: { className?: string }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/brand/loading.svg"
      alt=""
      aria-hidden
      width={140}
      height={160}
      className={cn("size-5 shrink-0 object-contain select-none", className)}
    />
  );
}
