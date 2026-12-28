"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/nextjs";
import { AlertTriangle, Check, Copy, ExternalLink, RefreshCw } from "lucide-react";
import {
  AUTH_CONNECTION_MESSAGE,
  androidChromeIntentUrl,
  isInAppBrowser,
} from "@/lib/auth-errors";
import { COMPANY, supportWhatsappUrl } from "@/lib/company";

/** Batas tunggu Clerk selesai dimuat sebelum menampilkan peringatan koneksi. */
const LOAD_TIMEOUT_MS = 10_000;

const noSubscribe = () => () => {};

function useUserAgentTest(test: (userAgent: string) => boolean): boolean {
  return useSyncExternalStore(noSubscribe, () => test(navigator.userAgent), () => false);
}

const isAndroid = (userAgent: string) => /Android/i.test(userAgent);

function LeaveInAppBrowser() {
  const android = useUserAgentTest(isAndroid);
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: biarkan pengguna menyalin manual dari address bar.
    }
  }

  function openInChrome() {
    const intent = androidChromeIntentUrl(window.location.href);
    if (intent) window.location.href = intent;
  }

  return (
    <div className="mt-2.5 flex flex-wrap gap-2">
      {android && (
        <button
          type="button"
          onClick={openInChrome}
          className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
        >
          <ExternalLink className="size-3.5" aria-hidden />
          Buka di Chrome
        </button>
      )}
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-paper"
      >
        {copied ? <Check className="size-3.5 text-emerald-600" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {copied ? "Tautan disalin" : "Salin tautan"}
      </button>
    </div>
  );
}

/**
 * Ditampilkan di atas form masuk:
 * 1. Memperingatkan jika halaman dibuka di browser bawaan WhatsApp/Instagram/TikTok
 *    (sering memblokir login Google dan cookie Clerk).
 * 2. Jika script Clerk belum termuat setelah 10 detik, tampilkan tombol muat ulang & CS WA.
 */
export function AuthEnvironmentHint() {
  const { isLoaded } = useAuth();
  const inApp = useUserAgentTest(isInAppBrowser);
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setStalled(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  if (!isLoaded && stalled) {
    return (
      <div
        role="alert"
        className="w-full max-w-sm rounded-2xl border border-coral/30 bg-coral/8 p-4 text-left text-sm text-ink"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">Layanan login belum termuat</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">{AUTH_CONNECTION_MESSAGE}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
              >
                <RefreshCw className="size-3.5" aria-hidden />
                Muat ulang
              </button>
              <a
                href={supportWhatsappUrl(`Halo CS ${COMPANY.brandName}, halaman login saya tidak mau termuat`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                Tanya CS di WA
              </a>
            </div>
            {inApp && <LeaveInAppBrowser />}
          </div>
        </div>
      </div>
    );
  }

  if (inApp) {
    return (
      <div
        role="status"
        className="w-full max-w-sm rounded-2xl border border-amber-500/35 bg-amber-50/90 p-4 text-left text-sm text-ink"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">Sebaiknya buka di Chrome atau Safari</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Browser bawaan aplikasi (WhatsApp, Instagram, TikTok, dll.) sering memblokir login Google
              dan sesi masuk. Ketuk menu ⋮ atau ⋯ lalu pilih “Buka di browser”.
            </p>
            <LeaveInAppBrowser />
          </div>
        </div>
      </div>
    );
  }

  return null;
}
