import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";
import { BrandIcon, CoverDots, DateTile, coverClass } from "@/components/dashboard/brand";
import { FOOTER_ATTRIBUTION, LEGAL_LINKS } from "@/lib/company";
import { formatEventDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Pembungkus halaman publik tamu (/e/[slug] dan /e/[slug]/album):
 * memakai tema kertas hangat (.brand) dengan pendar warna lembut di latar
 * agar terasa hangat, meriah, dan senada dengan dashboard.
 */
export function GuestShell({
  children,
  wide = false,
  topBar,
}: {
  children: React.ReactNode;
  wide?: boolean;
  topBar?: React.ReactNode;
}) {
  return (
    <div className="brand relative flex flex-1 flex-col overflow-x-clip">
      {/* Latar dekoratif ringan (murni CSS, tanpa JS) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 [mask-image:linear-gradient(to_bottom,black_25%,transparent)] bg-[radial-gradient(var(--color-paper-deep)_1.5px,transparent_1.5px)] [background-size:20px_20px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-marigold/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-40 -left-28 size-64 rounded-full bg-coral/15 blur-3xl"
      />

      {topBar && (
        <div className="sticky top-0 z-30 border-b border-ink/5 bg-paper/85 backdrop-blur-md">
          <div
            className={cn(
              "mx-auto flex h-14 w-full items-center justify-between gap-3 px-4",
              wide ? "max-w-5xl sm:px-6" : "max-w-md",
            )}
          >
            {topBar}
          </div>
        </div>
      )}

      <main
        className={cn(
          "relative mx-auto flex w-full flex-1 flex-col gap-5 px-4 pt-5 pb-8",
          wide ? "max-w-5xl sm:px-6 sm:pt-7 sm:pb-12" : "max-w-md sm:pt-8",
        )}
      >
        {children}
      </main>

      <footer className="relative mt-auto border-t border-ink/8 px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <div className="mx-auto flex max-w-md flex-col items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <BrandIcon className="size-5" />
            <span>
              Dibuat dengan <strong className="font-display font-semibold text-ink">Galeri Tamu</strong>
            </span>
          </Link>
          <nav aria-label="Tautan legal" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-medium text-ink-soft">
            {LEGAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-ink hover:underline">
                {item.shortLabel}
              </Link>
            ))}
          </nav>
          <p className="text-[11px] leading-relaxed text-ink-soft/85">{FOOTER_ATTRIBUTION}</p>
        </div>
      </footer>
    </div>
  );
}

/**
 * Kartu hero acara untuk halaman publik tamu: memakai foto sampul jika ada,
 * atau gradasi khas event (sama dengan kartu dashboard) + ubin tanggal kalender.
 */
export function GuestEventHero({
  eventId,
  name,
  eventDate,
  coverUrl,
  badge,
  subtitle,
  compact = false,
  actions,
}: {
  eventId: string;
  name: string;
  eventDate: string;
  coverUrl: string | null;
  badge?: React.ReactNode;
  subtitle?: string;
  compact?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <header className="overflow-hidden rounded-3xl bg-card shadow-[0_10px_30px_-14px_rgb(34_28_24/0.16)] ring-1 ring-ink/10">
      <div
        className={cn(
          "relative w-full overflow-hidden",
          compact ? (coverUrl ? "h-36 sm:h-48" : "h-28 sm:h-36") : coverUrl ? "aspect-[16/9]" : "h-32 sm:h-36",
          !coverUrl && coverClass(eventId),
        )}
      >
        {coverUrl ? (
          <>
            {/* Cover dimuat langsung dari CDN R2, bukan lewat server. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverUrl} alt="" className="size-full object-cover" fetchPriority="high" />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-ink/15"
            />
          </>
        ) : (
          <>
            <CoverDots />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-8 -bottom-10 size-36 rounded-full bg-white/15 blur-xl"
            />
          </>
        )}

        {badge && <div className="absolute top-3 right-3 z-10">{badge}</div>}
      </div>

      <div className="relative px-5 pt-9 pb-5 sm:px-6 sm:pb-6">
        <DateTile date={eventDate} className="absolute -top-7 left-5 sm:left-6" />

        <div className={cn("flex flex-col gap-4", actions && "sm:flex-row sm:items-end sm:justify-between")}>
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight font-semibold tracking-tight break-words text-ink sm:text-3xl">
              {name}
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-ink-soft">
              <CalendarDays className="size-3.5 shrink-0 text-coral" aria-hidden />
              <span>{formatEventDate(eventDate)}</span>
            </p>
            {subtitle && <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
          </div>
          {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:shrink-0">{actions}</div>}
        </div>
      </div>
    </header>
  );
}

/** Pil kecil di sudut kanan atas sampul (jumlah foto terkumpul / status). */
export function CoverPill({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "live" | "closed";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-sm backdrop-blur-md",
        tone === "light" && "bg-paper/90 text-ink ring-1 ring-ink/10",
        tone === "live" && "bg-paper/95 text-ink ring-1 ring-ink/10",
        tone === "closed" && "bg-ink/80 text-paper",
      )}
    >
      {tone === "live" && <span className="size-2 animate-live rounded-full bg-coral" aria-hidden />}
      {tone === "light" && <Sparkles className="size-3 text-coral" aria-hidden />}
      {children}
    </span>
  );
}
