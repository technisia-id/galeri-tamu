"use client";

import { useEffect, useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { LogIn } from "lucide-react";
import { withSessionRecovery, type RefreshOutcome } from "@/lib/session-recovery";

/**
 * Memperbarui token Clerk 60 detik yang kedaluwarsa secara otomatis saat organizer
 * menjalankan Server Action setelah tab didiamkan/laptop tidur.
 * Jika sesi memang sudah habis, tampilkan dialog "Sesi login berakhir" agar
 * organizer bisa masuk lagi dan langsung kembali ke halaman yang sama.
 */
export function SessionRecovery() {
  const clerk = useClerk();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const original = window.fetch;

    async function refresh(): Promise<RefreshOutcome> {
      if (!clerk.loaded) return "unavailable";
      if (!clerk.session) return "signed-out";
      try {
        // Token baru sekaligus memperbarui cookie `__session` yang dibaca proxy.
        const token = await clerk.session.getToken({ skipCache: true });
        return token ? "refreshed" : "signed-out";
      } catch {
        return "unavailable";
      }
    }

    const wrapped = withSessionRecovery(original.bind(window), {
      origin: window.location.origin,
      refresh,
      onSignedOut: () => setExpired(true),
    });
    window.fetch = wrapped;
    return () => {
      if (window.fetch === wrapped) window.fetch = original;
    };
  }, [clerk]);

  if (!expired) return null;

  function signInAgain() {
    const here = window.location.pathname + window.location.search;
    const login = `/login?redirect_url=${encodeURIComponent(here)}`;
    // Lewat signOut agar halaman login tidak melihat sesi setengah mati lalu memantul balik.
    clerk.signOut({ redirectUrl: login }).catch(() => {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- perlu muat ulang penuh untuk membersihkan state sesi
      window.location.assign(login);
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-ink/10 bg-white p-6 shadow-xl">
        <h2 id="session-expired-title" className="font-display text-lg font-semibold text-ink">
          Sesi login berakhir
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Untuk keamanan, Anda perlu masuk lagi. Setelah masuk, Anda akan kembali ke halaman ini.
          Perubahan terakhir mungkin belum tersimpan — ulangi setelah masuk.
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={signInAgain}
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
          >
            <LogIn className="size-4" aria-hidden />
            Masuk lagi
          </button>
        </div>
      </div>
    </div>
  );
}
