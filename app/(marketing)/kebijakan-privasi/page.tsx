import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";
import { COMPANY } from "@/lib/company";
import { formatStorageDays, PLAN_IDS, PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: `Kebijakan privasi dan pelindungan data pribadi ${COMPANY.brandName} mengacu pada UU PDP No. 27 Tahun 2022.`,
  alternates: { canonical: "/kebijakan-privasi" },
  openGraph: {
    url: "/kebijakan-privasi",
    title: `Kebijakan Privasi · ${COMPANY.brandName}`,
    description: `Kebijakan privasi dan pelindungan data pribadi ${COMPANY.brandName} mengacu pada UU PDP No. 27 Tahun 2022.`,
  },
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      currentPath="/kebijakan-privasi"
      eyebrow="Pelindungan Data Pribadi"
      title="Kebijakan Privasi"
      summary={`Penjelasan mengenai cara ${COMPANY.legalName} mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi di ${COMPANY.brandName}, mengacu pada Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).`}
    >
      <section className="space-y-3">
        <h2>1. Pengelola Layanan</h2>
        <p>
          Layanan <strong>{COMPANY.brandName}</strong> ({COMPANY.domain}) dikelola oleh{" "}
          <strong>{COMPANY.legalName}</strong> (NIB: <strong>{COMPANY.nib}</strong>), beralamat di{" "}
          {COMPANY.addressFull}.
        </p>
      </section>

      <section className="space-y-3">
        <h2>2. Data Pribadi yang Kami Kumpulkan</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Data Akun Penyelenggara:</strong> nama, alamat email, dan nomor telepon (apabila diberikan) saat
            mendaftar atau mengelola acara.
          </li>
          <li>
            <strong>Data Pembayaran:</strong> status transaksi, nominal, dan referensi pesanan yang diterima dari{" "}
            {COMPANY.paymentGateway}. Kami <strong>tidak</strong> menyimpan nomor kartu kredit/debit, PIN, atau data
            rekening bank Anda; seluruh detail pembayaran diproses langsung oleh {COMPANY.paymentGateway}.
          </li>
          <li>
            <strong>Data Tamu:</strong> foto yang diunggah ke halaman acara serta nama tamu (bersifat opsional, jika
            diisi oleh tamu).
          </li>
          <li>
            <strong>Data Teknis:</strong> alamat IP, jenis perangkat dan peramban (browser), serta catatan log akses
            untuk menjaga keamanan sistem, mencegah penyalahgunaan, dan memastikan layanan berjalan lancar.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>3. Foto Wajah, Peran Pemrosesan, dan Komitmen Penggunaan</h2>
        <p>
          Foto yang menampilkan wajah seseorang merupakan <strong>data pribadi</strong>. Dalam penyelenggaraan acara,{" "}
          <strong>Penyelenggara Acara</strong> menentukan tujuan pengumpulan serta tampilan galeri acaranya, sedangkan{" "}
          <strong>{COMPANY.brandName}</strong> memproses dan menampilkan foto tersebut atas instruksi Penyelenggara.
        </p>
        <p>Kami berkomitmen penuh terhadap privasi foto Anda:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Tidak ada pengenalan wajah (face recognition)</strong> atau pemindaian biometrik terhadap foto.
          </li>
          <li>
            <strong>Tidak menjual</strong> foto maupun data pribadi Anda kepada pihak mana pun.
          </li>
          <li>
            <strong>Tidak menggunakan foto</strong> untuk melatih model kecerdasan buatan (AI).
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>4. Pembagian Data dengan Pihak Ketiga</h2>
        <p>Kami hanya membagikan data seperlunya kepada pihak ketiga berikut untuk menjalankan layanan:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>{COMPANY.paymentGateway}:</strong> untuk memproses pembayaran paket dan pengembalian dana.
          </li>
          <li>
            <strong>WhatsApp:</strong> apabila Anda memilih menghubungi layanan bantuan pelanggan kami melalui
            WhatsApp.
          </li>
          <li>
            <strong>Penyedia layanan cloud/hosting pihak ketiga</strong> yang terikat kewajiban kerahasiaan dan
            keamanan data untuk menyimpan berkas foto, basis data, serta menjalankan infrastruktur situs.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>5. Lokasi Penyimpanan Data</h2>
        <p>
          Data pribadi dan foto yang diunggah dapat disimpan di server dalam atau luar wilayah Indonesia dengan
          perlindungan yang setara sesuai ketentuan UU PDP.
        </p>
      </section>

      <section className="space-y-3">
        <h2>6. Masa Penyimpanan (Retensi) Data</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Foto acara:</strong> disimpan sesuai paket yang dipilih Penyelenggara, yaitu{" "}
            {PLAN_IDS.map((id) => `${PLANS[id].name} selama ${formatStorageDays(PLANS[id].storageDays)}`).join(", ")}{" "}
            setelah hari acara. Setelah masa simpan berakhir, foto akan dihapus permanen paling lambat 7 (tujuh) hari
            kemudian.
          </li>
          <li>
            <strong>Data akun Penyelenggara dan riwayat transaksi:</strong> disimpan selama akun aktif atau sepanjang
            diperlukan untuk memenuhi kewajiban pembukuan dan peraturan perundang-undangan yang berlaku.
          </li>
          <li>
            <strong>Data log teknis:</strong> disimpan dalam jangka waktu terbatas untuk keperluan keamanan sistem,
            pencegahan penyalahgunaan, dan pemecahan masalah teknis, lalu dihapus atau dianonimkan secara berkala.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>7. Hak Subjek Data</h2>
        <p>Sesuai UU PDP No. 27 Tahun 2022, Anda berhak untuk:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Memperoleh informasi dan mengakses data pribadi Anda yang tersimpan di sistem kami.</li>
          <li>Meminta perbaikan (koreksi) atas data pribadi yang tidak akurat atau tidak lengkap.</li>
          <li>Meminta penghapusan data pribadi atau mengakhiri pemrosesan data sesuai ketentuan hukum.</li>
          <li>Menarik kembali persetujuan pemrosesan data pribadi yang sebelumnya diberikan.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>8. Cara Tamu Meminta Penghapusan Foto</h2>
        <p>
          Apabila Anda adalah tamu acara dan ingin menghapus foto yang Anda unggah atau foto yang menampilkan diri
          Anda, tersedia dua jalur yang mudah:
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Menghubungi langsung <strong>Penyelenggara Acara</strong> yang dapat menyembunyikan atau menghapus foto
            seketika dari dashboard acara.
          </li>
          <li>
            Mengirimkan permintaan langsung ke email{" "}
            <a href={COMPANY.emailHref}>{COMPANY.email}</a> dengan menyebutkan nama/tautan acara serta keterangan
            foto yang ingin dihapus. Tim kami akan merespons dan menindaklanjuti permintaan Anda paling lambat{" "}
            <strong>3×24 jam kerja</strong>.
          </li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2>9. Pelindungan Data Anak di Bawah Umur</h2>
        <p>
          Foto yang menampilkan anak di bawah umur hanya boleh diunggah dengan izin orang tua atau wali yang sah.
          Apabila orang tua, wali, atau pihak terkait meminta penghapusan foto anak di bawah umur dari suatu galeri,
          permintaan tersebut akan kami <strong>prioritaskan</strong> untuk segera dihapus.
        </p>
      </section>

      <section className="space-y-3">
        <h2>10. Pemberitahuan Kegagalan Pelindungan Data (Kebocoran Data)</h2>
        <p>
          Kami menerapkan langkah pengamanan teknis dan organisatoris yang wajar untuk melindungi data pribadi.
          Apabila terjadi kegagalan pelindungan data pribadi (kebocoran data), kami akan segera mengambil tindakan
          penanganan serta menyampaikan pemberitahuan tertulis kepada subjek data yang terdampak dan/atau lembaga
          berwenang paling lambat <strong>3×24 jam</strong> sejak insiden diketahui, memuat jenis data yang
          terdampak, waktu kejadian, serta langkah pemulihan yang dilakukan, sesuai ketentuan UU PDP.
        </p>
      </section>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5">
        <h3>Hubungi Kami Terkait Privasi</h3>
        <p>
          Untuk pertanyaan privasi atau permintaan hak subjek data, hubungi kami di{" "}
          <a href={COMPANY.emailHref}>{COMPANY.email}</a>, WhatsApp{" "}
          <a href={COMPANY.supportWhatsappHref} target="_blank" rel="noopener noreferrer">
            {COMPANY.supportPhoneDisplay}
          </a>
          , atau kunjungi halaman <Link href="/kontak">Kontak</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
