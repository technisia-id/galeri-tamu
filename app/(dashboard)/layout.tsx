import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@clerk/nextjs";
import { CalendarHeart, LogOut, Receipt } from "lucide-react";
import { fraunces, jakarta } from "@/app/fonts";
import { AuthProvider } from "@/components/auth-provider";
import { BrandLogo } from "@/components/dashboard/brand";
import { FloatingWhatsapp, WhatsappIcon } from "@/components/floating-whatsapp";
import { SessionRecovery } from "@/components/session-recovery";
import { SiteFooter } from "@/components/site-footer";
import { COMPANY, supportWhatsappUrl } from "@/lib/company";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const NAV_LINK =
  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink";

const DASHBOARD_CS_MESSAGE = `Halo CS ${COMPANY.brandName}, saya mau tanya soal dashboard`;

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthProvider>
      <SessionRecovery />
      <div className={`brand ${fraunces.variable} ${jakarta.variable} flex flex-1 flex-col font-jakarta`}>
        <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-6">
              <Link href="/events" aria-label="Galeri Tamu, ke daftar event">
                <BrandLogo responsive />
              </Link>
              <nav aria-label="Navigasi dashboard" className="flex items-center gap-1">
                <Link href="/events" className={NAV_LINK}>
                  <CalendarHeart className="size-4" aria-hidden />
                  Event
                </Link>
                <Link href="/payments" className={NAV_LINK}>
                  <Receipt className="size-4" aria-hidden />
                  Pembayaran
                </Link>
              </nav>
            </div>
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <a
                href={supportWhatsappUrl(DASHBOARD_CS_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                title={`Bingung? Tanya CS di WA ${COMPANY.supportPhoneDisplay}`}
                aria-label={`Bingung? Tanya CS di WhatsApp ${COMPANY.supportPhoneDisplay}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 focus-visible:ring-3 focus-visible:ring-emerald-500/40 focus-visible:outline-none sm:px-3"
              >
                <WhatsappIcon className="size-4 text-[#1fa855]" />
                <span className="hidden lg:inline">Bingung? Tanya CS di WA</span>
                <span className="hidden sm:inline lg:hidden">Tanya CS</span>
              </a>
              <Suspense fallback={<span className="size-9 rounded-full bg-paper-deep" />}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <SiteFooter compact />
        <FloatingWhatsapp message={DASHBOARD_CS_MESSAGE} />
      </div>
    </AuthProvider>
  );
}

async function UserMenu() {
  const user = await requireUser();
  const label = user.name ?? user.email ?? "Akun";
  const initial = label.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden max-w-48 truncate text-sm font-medium text-ink-soft md:inline">{label}</span>
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-marigold font-display text-base font-semibold text-ink ring-2 ring-paper"
      >
        {initial}
      </span>
      <SignOutButton redirectUrl="/">
        <button
          type="button"
          className="grid size-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          aria-label="Keluar"
          title="Keluar"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </SignOutButton>
    </div>
  );
}
