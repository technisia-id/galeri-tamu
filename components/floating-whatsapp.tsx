import { COMPANY, supportWhatsappUrl } from "@/lib/company";
import { cn } from "@/lib/utils";

type FloatingWhatsappProps = {
  /** Pesan pembuka otomatis saat pengguna membuka chat WhatsApp. */
  message?: string;
  className?: string;
};

/** Ikon WhatsApp sederhana (SVG inline agar tidak butuh dependency tambahan). */
export function WhatsappIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-5 shrink-0", className)}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42Zm-8.46 18.33h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.73.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.65 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7.01c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

/**
 * Tombol melayang "Tanya CS" yang langsung mengarah ke WhatsApp resmi.
 * Dipasang di landing, halaman legal/kontak, demo, login, dan dashboard
 * (tidak dipasang di /e/[slug] agar tidak mengganggu tamu & layar slideshow).
 */
export function FloatingWhatsapp({
  message = `Halo CS ${COMPANY.brandName}, saya mau tanya soal ${COMPANY.brandName}`,
  className,
}: FloatingWhatsappProps) {
  return (
    <a
      href={supportWhatsappUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Tanya CS lewat WhatsApp ${COMPANY.supportPhoneDisplay}`}
      title={`Tanya CS lewat WhatsApp (${COMPANY.supportPhoneDisplay})`}
      className={cn(
        "fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#1fa855] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 ring-1 ring-white/25 transition-all hover:-translate-y-0.5 hover:bg-[#199148] hover:shadow-xl focus-visible:ring-3 focus-visible:ring-emerald-500/50 focus-visible:outline-none sm:right-6 sm:bottom-6",
        className,
      )}
    >
      <WhatsappIcon className="size-5" />
      <span className="hidden sm:inline">Tanya CS</span>
    </a>
  );
}
