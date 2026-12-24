import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@clerk/nextjs";
import { CalendarHeart, LogOut, Receipt } from "lucide-react";
import { fraunces, jakarta } from "@/app/fonts";
import { AuthProvider } from "@/components/auth-provider";
import { BrandLogo } from "@/components/dashboard/brand";
import { SiteFooter } from "@/components/site-footer";
import { requireUser } from "@/lib/session";

const NAV_LINK =
  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <AuthProvider>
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
            <Suspense fallback={<span className="size-9 rounded-full bg-paper-deep" />}>
              <UserMenu />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <SiteFooter compact />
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
