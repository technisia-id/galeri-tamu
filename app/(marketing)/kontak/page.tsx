import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Mail, MapPin, MessageCircle } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Kontak",
  description: `Informasi kontak resmi, dukungan pelanggan, alamat, dan legalitas ${COMPANY.brandName} (${COMPANY.legalName}).`,
  alternates: { canonical: "/kontak" },
  openGraph: {
    url: "/kontak",
    title: `Kontak · ${COMPANY.brandName}`,
    description: `Informasi kontak resmi, dukungan pelanggan, alamat, dan legalitas ${COMPANY.brandName} (${COMPANY.legalName}).`,
  },
};

export default function ContactPage() {
  return (
    <LegalPageShell
      currentPath="/kontak"
      eyebrow="Hubungi Kami"
      title="Kontak & Informasi Perusahaan"
      summary={`Ada pertanyaan tentang acara, pembayaran, privasi, atau permintaan penghapusan foto? Hubungi tim ${COMPANY.brandName} melalui saluran resmi berikut.`}
      showLastUpdated={false}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral/12 text-coral">
              <Mail className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Email Dukungan</p>
              <a href={COMPANY.emailHref} className="text-base font-semibold text-ink">
                {COMPANY.email}
              </a>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Untuk bantuan umum, pengajuan refund, dan permintaan penghapusan foto tamu (respons maksimal 3×24 jam
            kerja).
          </p>
        </div>

        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lagoon/12 text-lagoon">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">WhatsApp / Telepon</p>
              <a
                href={COMPANY.supportWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-base font-semibold text-ink"
              >
                {COMPANY.supportPhoneDisplay}
              </a>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Saluran cepat untuk bantuan teknis penyelenggara sebelum maupun saat hari acara.
          </p>
        </div>
      </div>

      <section className="space-y-4 rounded-2xl border border-ink/10 bg-white p-6">
        <h2>Identitas Resmi Perusahaan</h2>
        <dl className="space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 size-5 shrink-0 text-coral" aria-hidden />
            <div>
              <dt className="font-semibold text-ink">Nama Perusahaan &amp; NIB</dt>
              <dd className="mt-0.5 text-ink-soft">
                {COMPANY.legalName} · NIB {COMPANY.nib}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 size-5 shrink-0 text-coral" aria-hidden />
            <div>
              <dt className="font-semibold text-ink">Alamat Lengkap</dt>
              <dd className="mt-0.5 text-ink-soft">{COMPANY.addressFull}</dd>
            </div>
          </div>
        </dl>
      </section>

      <section className="space-y-2">
        <h2>Tautan Kebijakan</h2>
        <p>
          Sebelum menghubungi kami, Anda mungkin menemukan jawaban lebih cepat di halaman{" "}
          <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link>,{" "}
          <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>, atau{" "}
          <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
