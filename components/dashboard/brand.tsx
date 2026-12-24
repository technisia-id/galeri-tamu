import { cn } from "@/lib/utils";

/** Logo horizontal merek Galeri Tamu (ikon kamera berkedip + wordmark). */
export function BrandLogo({
  className,
  tone = "default",
  responsive = false,
}: {
  className?: string;
  tone?: "default" | "white";
  /** Jika true, di layar kecil (< sm) hanya tampilkan ikon kamera agar hemat ruang. */
  responsive?: boolean;
}) {
  const fullSrc = tone === "white" ? "/brand/logo-white.svg" : "/brand/logo.svg";

  if (responsive) {
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/icon.svg"
          alt="Galeri Tamu"
          width={100}
          height={100}
          className="size-9 shrink-0 sm:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fullSrc}
          alt="Galeri Tamu"
          width={1070}
          height={260}
          className="hidden h-9 w-auto shrink-0 sm:block"
        />
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={fullSrc}
      alt="Galeri Tamu"
      width={1070}
      height={260}
      className={cn("h-9 w-auto shrink-0", className)}
    />
  );
}

/** Ikon kamera Galeri Tamu tanpa tulisan (untuk ruang sempit / badge kecil). */
export function BrandIcon({ className }: { className?: string }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/brand/icon.svg"
      alt=""
      aria-hidden
      width={100}
      height={100}
      className={cn("size-7 shrink-0", className)}
    />
  );
}

// Gradasi sampul event; dipilih tetap dari id agar tiap event punya warna sendiri yang konsisten.
const COVERS = [
  "from-coral via-[#f07a62] to-marigold",
  "from-lagoon via-[#2f9484] to-[#9fd3b8]",
  "from-[#5b4bc4] via-[#8a63c9] to-coral",
  "from-marigold via-[#f5c16a] to-[#f7e2b5]",
  "from-night via-[#3b2b5c] to-[#5b4bc4]",
  "from-[#c2410c] via-coral to-[#f9a8b8]",
] as const;

export function coverClass(eventId: string): string {
  let hash = 0;
  for (let i = 0; i < eventId.length; i++) hash = (hash * 31 + eventId.charCodeAt(i)) >>> 0;
  return `bg-gradient-to-br ${COVERS[hash % COVERS.length]}`;
}

/** Pola titik halus di atas gradasi sampul. */
export function CoverDots() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:14px_14px]"
    />
  );
}

/**
 * Latar banner event untuk dashboard & pratinjau: tampilkan foto banner jika ada
 * (dengan gradasi halus agar badge tetap terbaca), atau gradasi khas event + titik.
 * Dibungkus `absolute inset-0 overflow-hidden` agar DateTile yang menonjol ke bawah
 * tidak terpotong.
 */
export function EventCoverBackdrop({
  eventId,
  coverUrl,
}: {
  eventId: string;
  coverUrl?: string | null;
}) {
  if (!coverUrl) {
    return (
      <span aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", coverClass(eventId))}>
        <CoverDots />
      </span>
    );
  }
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-night/10">
      {/* Banner dimuat langsung dari CDN R2 (atau object URL pratinjau lokal), bukan lewat server. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={coverUrl} alt="" className="size-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-ink/20" />
    </span>
  );
}

/** Kotak tanggal ala kalender: "DES / 20". Input kolom DATE (YYYY-MM-DD). */
export function DateTile({ date, className }: { date: string; className?: string }) {
  const d = new Date(`${date}T00:00:00+07:00`);
  const day = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric" }).format(d);
  const month = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", month: "short" }).format(d);
  return (
    <span
      aria-hidden
      className={cn(
        "flex w-14 flex-col items-center overflow-hidden rounded-xl bg-white text-ink shadow-[3px_3px_0_0_var(--color-ink)] ring-1 ring-ink",
        className,
      )}
    >
      <span className="w-full bg-ink py-0.5 text-center text-[10px] font-bold tracking-widest text-paper uppercase">
        {month.replace(".", "")}
      </span>
      <span className="py-1 font-display text-2xl leading-none font-semibold">{day}</span>
    </span>
  );
}
