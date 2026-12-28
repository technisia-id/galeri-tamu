import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Kebijakan Refund",
  description: `Ketentuan dan prosedur pengembalian dana (refund) untuk pembayaran paket ${COMPANY.brandName} melalui ${COMPANY.paymentGateway}.`,
  alternates: { canonical: "/kebijakan-refund" },
  openGraph: {
    url: "/kebijakan-refund",
    title: `Kebijakan Refund · ${COMPANY.brandName}`,
    description: `Ketentuan dan prosedur pengembalian dana (refund) untuk pembayaran paket ${COMPANY.brandName} melalui ${COMPANY.paymentGateway}.`,
  },
};

export default function RefundPage() {
  return (
    <LegalPageShell
      currentPath="/kebijakan-refund"
      eyebrow="Pembayaran & Pengembalian Dana"
      title="Kebijakan Refund"
      summary={`Ketentuan pengembalian dana atas pembelian atau peningkatan paket acara di ${COMPANY.brandName} yang diproses melalui ${COMPANY.paymentGateway}.`}
    >
      <section className="space-y-3">
        <h2>1. Kondisi yang Berhak Mendapatkan Refund Penuh (100%)</h2>
        <p>Kami memberikan pengembalian dana penuh apabila terjadi salah satu kondisi berikut:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Pembayaran ganda:</strong> Anda tertagih lebih dari satu kali untuk acara dan paket yang sama
            akibat gangguan transaksi.
          </li>
          <li>
            <strong>Gangguan sistem pada hari acara:</strong> layanan {COMPANY.brandName} gagal berfungsi pada hari
            acara berlangsung akibat kesalahan teknis pada sistem kami.
          </li>
          <li>
            <strong>Pembatalan sebelum acara dimulai:</strong> permintaan diajukan sebelum tanggal acara dimulai{" "}
            <strong>dan</strong> belum ada satu pun foto yang diunggah ke galeri acara tersebut.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>2. Kondisi yang Tidak Dapat Dikembalikan Dananya</h2>
        <p>Pengembalian dana tidak berlaku untuk kondisi berikut:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Acara sudah berlangsung atau sudah terdapat foto yang diunggah ke galeri acara.</li>
          <li>
            Kesalahan input dari pihak Penyelenggara (seperti salah memilih paket, salah mengisi tanggal acara, atau
            salah memilih acara yang ditingkatkan).
          </li>
          <li>
            Peningkatan (upgrade) paket yang kuota atau fiturnya sudah terpakai (misalnya jumlah foto melebihi paket
            sebelumnya, atau fitur paket berbayar sudah digunakan).
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>3. Prosedur Pengajuan Refund</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Kirimkan permohonan refund melalui email ke{" "}
            <a href={COMPANY.emailHref}>{COMPANY.email}</a> atau WhatsApp ke{" "}
            <a href={COMPANY.supportWhatsappHref} target="_blank" rel="noopener noreferrer">
              {COMPANY.supportPhoneDisplay}
            </a>{" "}
            dengan menyertakan:
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <strong>ID acara</strong> (atau tautan acara) serta email akun Penyelenggara.
              </li>
              <li>
                <strong>Tanggal pembayaran</strong> (dan bukti/referensi transaksi jika tersedia).
              </li>
              <li>
                <strong>Alasan pengajuan</strong> refund secara singkat dan jelas.
              </li>
            </ul>
          </li>
          <li>
            <strong>Verifikasi (1×24 jam kerja):</strong> tim kami akan memeriksa data transaksi dan status acara
            Anda, lalu menginformasikan hasil verifikasi maksimal dalam 1×24 jam kerja.
          </li>
          <li>
            <strong>Pengembalian dana (3–7 hari kerja):</strong> setelah permohonan disetujui, dana akan dikembalikan
            melalui <strong>{COMPANY.paymentGateway}</strong> ke metode pembayaran asal dalam waktu{" "}
            <strong>3–7 hari kerja</strong> (menyesuaikan proses masing-masing bank atau penyedia e-wallet).
          </li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2>4. Informasi Penerima Pembayaran</h2>
        <p>
          Seluruh pembayaran dan pengembalian dana diproses melalui <strong>{COMPANY.paymentGateway}</strong>. Selama
          masa transisi administratif, nama penerima transaksi tampil atas nama{" "}
          <strong>{COMPANY.transitionPayeeName}</strong> ({COMPANY.transitionPayeeRole}) hingga rekening dan akun
          merchant atas nama {COMPANY.legalName} aktif sepenuhnya.
        </p>
      </section>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5">
        <h3>Butuh Bantuan Pengajuan Refund?</h3>
        <p>
          Tim dukungan kami siap membantu melalui <a href={COMPANY.emailHref}>{COMPANY.email}</a> atau WhatsApp{" "}
          <a href={COMPANY.supportWhatsappHref} target="_blank" rel="noopener noreferrer">
            {COMPANY.supportPhoneDisplay}
          </a>
          . Lihat juga <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link> dan{" "}
          <Link href="/kontak">Kontak</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
