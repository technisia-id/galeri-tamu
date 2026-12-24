import Link from "next/link";
import { BrandLogo } from "@/components/dashboard/brand";
import { FOOTER_ATTRIBUTION, LEGAL_LINKS } from "@/lib/company";
import { cn } from "@/lib/utils";

type SiteFooterProps = {
  /** Tampilkan tautan navigasi landing (Feed Publik, Harga, Tanya jawab, Masuk). */
  showMarketingLinks?: boolean;
  /** Versi ringkas untuk halaman dashboard/login/demo. */
  compact?: boolean;
  className?: string;
};

export function SiteFooter({ showMarketingLinks = false, compact = false, className }: SiteFooterProps) {
  return (
    <footer className={cn("border-t border-ink/10 bg-paper/60", className)}>
      <div
        className={cn(
          "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6",
          compact ? "py-6" : "py-10",
        )}
      >
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo className={compact ? "h-7" : "h-9"} />
            </Link>
            {!compact && (
              <p className="text-sm text-ink-soft">Dibuat di Indonesia, untuk acara Indonesia 🇮🇩</p>
            )}
          </div>

          <nav aria-label="Tautan bawah" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink-soft">
            {showMarketingLinks && (
              <>
                <Link href="/demo" className="transition-colors hover:text-ink">
                  Feed Publik
                </Link>
                <a href="#harga" className="transition-colors hover:text-ink">
                  Harga
                </a>
                <a href="#tanya" className="transition-colors hover:text-ink">
                  Tanya jawab
                </a>
                <Link href="/login" className="transition-colors hover:text-ink">
                  Masuk
                </Link>
              </>
            )}
            {LEGAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-ink">
                {item.shortLabel}
              </Link>
            ))}
          </nav>
        </div>

        <p className="border-t border-ink/8 pt-4 text-xs leading-relaxed text-ink-soft">
          {FOOTER_ATTRIBUTION}
        </p>
      </div>
    </footer>
  );
}
