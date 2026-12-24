import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/dashboard/brand";
import { SiteFooter } from "@/components/site-footer";
import { LEGAL_LAST_UPDATED, LEGAL_LINKS } from "@/lib/company";
import { cn } from "@/lib/utils";

type LegalPageShellProps = {
  currentPath: string;
  eyebrow: string;
  title: string;
  summary: string;
  showLastUpdated?: boolean;
  children: React.ReactNode;
};

export function LegalPageShell({
  currentPath,
  eyebrow,
  title,
  summary,
  showLastUpdated = true,
  children,
}: LegalPageShellProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center">
            <BrandLogo className="h-9" />
          </Link>
          <nav aria-label="Navigasi legal" className="hidden items-center gap-6 text-sm font-semibold text-ink-soft md:flex">
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors hover:text-ink",
                  currentPath === item.href && "text-ink underline decoration-coral decoration-2 underline-offset-4",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-semibold hover:bg-ink/5 sm:inline-flex">
              Masuk
            </Link>
            <Link
              href="/events"
              className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-coral"
            >
              Buat event
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Kembali ke beranda
        </Link>

        <header className="mt-6 border-b border-ink/10 pb-8">
          <p className="text-xs font-bold tracking-wider text-coral uppercase">{eyebrow}</p>
          <h1 className="mt-2 font-display text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">{summary}</p>
          {showLastUpdated && (
            <p className="mt-4 inline-flex items-center rounded-full bg-paper-deep px-3 py-1 text-xs font-semibold text-ink-soft">
              Terakhir diperbarui: {LEGAL_LAST_UPDATED}
            </p>
          )}
        </header>

        <nav aria-label="Halaman legal lainnya" className="mt-6 flex flex-wrap gap-2 md:hidden">
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                currentPath === item.href
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/15 bg-white text-ink-soft hover:border-ink/40 hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <article className="mt-8 space-y-8 text-[15px] leading-relaxed text-ink-soft [&_a]:font-semibold [&_a]:text-ink [&_a]:underline [&_a]:decoration-coral/60 [&_a]:underline-offset-2 [&_a:hover]:text-coral [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-ink [&_li]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-ink">
          {children}
        </article>
      </main>

      <SiteFooter />
    </>
  );
}
