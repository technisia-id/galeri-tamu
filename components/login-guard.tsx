"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SignIn, useAuth, useClerk } from "@clerk/nextjs";
import { ShieldAlert } from "lucide-react";
import { AuthEnvironmentHint } from "@/components/auth-environment-hint";
import { LoadingState } from "@/components/loading";
import { COMPANY, supportWhatsappUrl } from "@/lib/company";
import {
  clearAuthBounces,
  recordAuthBounce,
  safeRedirectPath,
  sessionStore,
} from "@/lib/session-recovery";

/**
 * Pembungkus halaman `/login` yang mencegah masalah umum Clerk:
 * 1. `?session_reset=1` (dari server saat sesi JWT ada tapi user tidak valid) -> signOut bersih.
 * 2. Putaran `/login ⇄ /events` saat browser & server tidak sepakat soal sesi (jam perangkat meleset,
 *    cookie diblokir) -> berhenti setelah 3 kali dalam 60 detik dan tampilkan tombol "Keluar & masuk ulang".
 * 3. Peringatan browser bawaan aplikasi (WA/IG/TikTok) & timeout saat script Clerk gagal termuat.
 */
export function LoginGuard() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const searchParams = useSearchParams();

  const shouldReset = searchParams.get("session_reset") === "1";
  const rawRedirect = searchParams.get("redirect_url");

  const [stuck, setStuck] = useState(false);
  const [resetting, setResetting] = useState(shouldReset);
  const didTriggerReset = useRef(false);

  // Jika server mengarahkan dengan ?session_reset=1, bersihkan sesi lokal dulu agar tidak berputar.
  useEffect(() => {
    if (!shouldReset || !isLoaded || didTriggerReset.current) return;
    didTriggerReset.current = true;
    clearAuthBounces(sessionStore());
    signOut({ redirectUrl: "/login" }).catch(() => {
      window.location.replace("/login");
    });
  }, [shouldReset, isLoaded, signOut]);

  // Jika browser mengira sudah login di /login, arahkan penuh ke dashboard;
  // hentikan jika terjadi putaran >3 kali dalam 60 detik.
  useEffect(() => {
    if (shouldReset || !isLoaded || !isSignedIn) return;
    if (recordAuthBounce(sessionStore())) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStuck(true);
      return;
    }
    const target = safeRedirectPath(rawRedirect, window.location.origin);
    window.location.assign(target);
  }, [shouldReset, isLoaded, isSignedIn, rawRedirect]);

  async function handleResetSession() {
    clearAuthBounces(sessionStore());
    setResetting(true);
    setStuck(false);
    try {
      await signOut({ redirectUrl: "/login" });
    } catch {
      window.location.replace("/login");
    }
  }

  if (resetting) {
    return <LoadingState label="Mengatur ulang sesi masuk…" className="h-64 w-full max-w-sm" />;
  }

  if (stuck) {
    return (
      <div className="relative w-full max-w-sm rounded-2xl border border-ink/10 bg-white p-6 text-left shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldAlert className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="font-display text-lg font-semibold text-ink">Sesi perlu diatur ulang</h1>
            <p className="text-xs text-ink-soft">Browser dan server tidak sepakat soal sesi login Anda.</p>
          </div>
        </div>

        <ul className="mt-4 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-soft">
          <li>Pastikan tanggal &amp; jam perangkat diatur otomatis (jam yang meleset membuat sesi ditolak).</li>
          <li>Buka {COMPANY.brandName} langsung di Chrome atau Safari, bukan dari dalam WhatsApp/Instagram.</li>
          <li>Lalu tekan tombol di bawah untuk keluar dan masuk ulang.</li>
        </ul>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleResetSession}
            className="w-full rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
          >
            Keluar &amp; masuk ulang
          </button>
          <a
            href={supportWhatsappUrl(`Halo CS ${COMPANY.brandName}, saya mengalami kendala putaran login di browser`)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-2 text-center text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            Masih bermasalah? Tanya CS di WA
          </a>
        </div>
      </div>
    );
  }

  if (isLoaded && isSignedIn) {
    return <LoadingState label="Anda sudah masuk. Mengalihkan…" className="h-64 w-full max-w-sm" />;
  }

  return (
    <div className="relative flex w-full flex-col items-center gap-4">
      <AuthEnvironmentHint />
      <SignIn routing="path" path="/login" withSignUp />
    </div>
  );
}
