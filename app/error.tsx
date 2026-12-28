"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { COMPANY, supportWhatsappUrl } from "@/lib/company";

/**
 * Error boundary untuk halaman/layout di bawah root (mis. gangguan singkat DB atau Clerk
 * saat memuat dashboard). Tidak memakai hook Clerk karena juga membungkus halaman publik.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-1 items-center justify-center bg-[#fbf6ee] px-4 py-12 text-[#221c18]">
      <div className="w-full max-w-md rounded-2xl border border-[#221c18]/10 bg-white p-6 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-semibold">Halaman gagal dimuat</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5c5149]">
          Biasanya karena koneksi terputus atau server sedang sibuk sebentar. Coba lagi dalam
          beberapa detik.
        </p>
        {digest && <p className="mt-2 text-xs text-[#8a7d73]">Kode: {digest}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#221c18] px-4 py-2.5 text-sm font-semibold text-[#fbf6ee] transition-opacity hover:opacity-90"
          >
            <RefreshCw className="size-4" aria-hidden />
            Coba lagi
          </button>
          <Link
            href="/login?session_reset=1"
            className="inline-flex items-center rounded-xl border border-[#221c18]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#221c18] transition-colors hover:bg-[#fbf6ee]"
          >
            Masuk ulang
          </Link>
        </div>
        <div className="mt-4 border-t border-[#221c18]/8 pt-4">
          <a
            href={supportWhatsappUrl(
              `Halo CS ${COMPANY.brandName}, halaman saya gagal dimuat${digest ? ` (kode: ${digest})` : ""}`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Butuh bantuan? Tanya CS di WhatsApp ({COMPANY.supportPhoneDisplay})
          </a>
        </div>
      </div>
    </div>
  );
}
