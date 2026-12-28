import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo } from "@/components/dashboard/brand";
import { LoadingState } from "@/components/loading";
import { LoginGuard } from "@/components/login-guard";

export const metadata: Metadata = { title: "Masuk" };

// Satu halaman untuk masuk dan daftar (withSignUp). Sub-path seperti /login/factor-one dipakai
// Clerk untuk langkah verifikasi, jadi rutenya catch-all.
export default function LoginPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden px-4 py-12">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-marigold/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-coral/15 blur-3xl" />
      <Link href="/" className="relative">
        <BrandLogo className="h-11" />
      </Link>
      <p className="relative max-w-sm text-center text-sm text-ink-soft">
        Untuk penyelenggara acara. Tamu tidak perlu masuk.
      </p>
      {/* SignIn & useSearchParams membaca URL runtime, jadi dibungkus Suspense agar halaman tetap prerender. */}
      <Suspense fallback={<LoadingState label="Memuat halaman masuk…" className="h-96 w-full max-w-sm" />}>
        <LoginGuard />
      </Suspense>
    </main>
  );
}
