import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";
import { COMPANY } from "@/lib/company";
import { formatRupiah, formatStorageDays, PLAN_IDS, PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: `Syarat dan ketentuan penggunaan layanan ${COMPANY.brandName} oleh ${COMPANY.legalName}.`,
  alternates: { canonical: "/syarat-ketentuan" },
  openGraph: {
    url: "/syarat-ketentuan",
    title: `Syarat & Ketentuan · ${COMPANY.brandName}`,
    description: `Syarat dan ketentuan penggunaan layanan ${COMPANY.brandName} oleh ${COMPANY.legalName}.`,
  },
};

export default function TermsPage() {
  return (
    <LegalPageShell
      currentPath="/syarat-ketentuan"
      eyebrow="Ketentuan Layanan"
      title="Syarat & Ketentuan"
      summary={`Aturan penggunaan layanan ${COMPANY.brandName} (${COMPANY.domain}) bagi Penyelenggara Acara dan Tamu.`}
    >
      <section className="space-y-3">
        <h2>1. Identitas Penyedia Layanan</h2>
        <p>
          Layanan <strong>{COMPANY.brandName}</strong> ({COMPANY.domain}) dimiliki, dikembangkan, dan dikelola oleh{" "}
          <strong>{COMPANY.legalName}</strong> (NIB: <strong>{COMPANY.nib}</strong>), berkedudukan di{" "}
          {COMPANY.addressFull}.
        </p>
        <p>
          Dengan mengakses situs, membuat acara, melakukan pembayaran, atau mengunggah foto melalui{" "}
          {COMPANY.brandName}, Anda menyatakan telah membaca, memahami, dan menyetujui seluruh ketentuan ini.
        </p>
      </section>

      <section className="space-y-3">
        <h2>2. Jenis Pengguna</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Penyelenggara Acara:</strong> pihak yang mendaftar akun, membuat halaman acara, mengelola
            pengaturan moderasi/galeri, mengunduh foto, dan melakukan pembayaran paket layanan.
          </li>
          <li>
            <strong>Tamu:</strong> pihak yang mengakses halaman acara melalui kode QR atau tautan acara untuk
            mengunggah foto dan/atau melihat galeri acara tanpa perlu membuat akun.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>3. Paket Layanan dan Pembayaran</h2>
        <p>
          {COMPANY.brandName} menerapkan sistem <strong>bayar sekali per acara</strong> tanpa langganan berulang.
          Pilihan paket yang tersedia adalah:
        </p>
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 bg-paper-deep/60 text-ink">
              <tr>
                <th className="px-4 py-3 font-semibold">Paket</th>
                <th className="px-4 py-3 font-semibold">Harga</th>
                <th className="px-4 py-3 font-semibold">Batas Foto</th>
                <th className="px-4 py-3 font-semibold">Masa Simpan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {PLAN_IDS.map((id) => {
                const plan = PLANS[id];
                return (
                  <tr key={id}>
                    <td className="px-4 py-3 font-semibold text-ink">{plan.name}</td>
                    <td className="px-4 py-3">
                      {plan.priceIdr === 0 ? "Gratis" : formatRupiah(plan.priceIdr)}
                    </td>
                    <td className="px-4 py-3">{plan.photoLimit.toLocaleString("id-ID")} foto</td>
                    <td className="px-4 py-3">{formatStorageDays(plan.storageDays)} setelah hari acara</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          Penyelenggara dapat memulai dari paket {PLANS.free.name} dan melakukan peningkatan (upgrade) paket kapan
          saja dengan membayar selisih harga antar paket.
        </p>
        <p>
          Seluruh transaksi pembayaran diproses melalui <strong>{COMPANY.paymentGateway}</strong> menggunakan metode{" "}
          {COMPANY.paymentMethods}. Selama masa transisi administratif, pembayaran diterima atas nama perorangan{" "}
          <strong>{COMPANY.transitionPayeeName}</strong> ({COMPANY.transitionPayeeRole}) melalui{" "}
          {COMPANY.paymentGateway}, dan akan dialihkan ke rekening serta akun merchant atas nama{" "}
          {COMPANY.legalName} setelah proses aktivasi selesai. Ketentuan pengembalian dana diatur secara terpisah
          pada <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
        </p>
      </section>

      <section className="space-y-3">
        <h2>4. Kewajiban Penyelenggara Acara</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Memberi tahu para tamu (misalnya melalui poster QR, MC, atau pengumuman acara) bahwa foto yang diunggah
            dapat ditampilkan di layar slideshow dan/atau galeri acara.
          </li>
          <li>
            Bertanggung jawab penuh atas jalannya acara, pengelolaan moderasi, serta seluruh isi galeri acara yang
            dibuatnya.
          </li>
          <li>
            Menjaga kerahasiaan akses akun serta menggunakan tautan acara sesuai peruntukannya.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>5. Konten Terlarang dan Moderasi</h2>
        <p>Pengguna (baik Penyelenggara maupun Tamu) dilarang mengunggah foto atau konten yang mengandung:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Pornografi, ketelanjangan, atau muatan seksual yang tidak pantas.</li>
          <li>Kekerasan, ancaman, atau konten yang membahayakan keselamatan.</li>
          <li>Ujaran kebencian, diskriminasi, atau muatan yang menyinggung SARA.</li>
          <li>Konten yang melanggar hukum di Indonesia atau melanggar hak cipta pihak lain.</li>
          <li>Foto orang lain yang bersifat merugikan, melecehkan, atau disebarkan tanpa izin.</li>
        </ul>
        <p>
          Penyelenggara dapat menyembunyikan atau menghapus foto dari galerinya kapan saja.{" "}
          {COMPANY.brandName} berhak menghapus konten yang melanggar ketentuan ini dan menangguhkan atau menutup
          acara tanpa pemberitahuan sebelumnya apabila ditemukan pelanggaran berat atau laporan yang valid.
        </p>
      </section>

      <section className="space-y-3">
        <h2>6. Kepemilikan dan Lisensi Foto</h2>
        <p>
          Hak kepemilikan atas setiap foto tetap sepenuhnya berada pada pengunggah foto. Dengan mengunggah foto ke{" "}
          {COMPANY.brandName}, pengunggah memberikan izin (lisensi) terbatas, non-eksklusif, dan bebas royalti kepada{" "}
          {COMPANY.brandName} semata-mata untuk menyimpan, mengompres, memproses secara teknis, dan menampilkan foto
          tersebut pada slideshow, galeri, serta unduhan acara yang bersangkutan.
        </p>
        <p>
          Kami <strong>tidak</strong> menggunakan foto pengguna untuk keperluan iklan, promosi, atau pemasaran tanpa
          persetujuan tertulis terlebih dahulu dari pihak yang berhak.
        </p>
      </section>

      <section className="space-y-3">
        <h2>7. Masa Simpan dan Penghapusan Otomatis</h2>
        <p>
          Foto disimpan sesuai masa simpan paket yang dipilih:{" "}
          {PLAN_IDS.map((id) => `${PLANS[id].name} (${formatStorageDays(PLANS[id].storageDays)})`).join(", ")}{" "}
          dihitung setelah hari acara berakhir.
        </p>
        <p>
          Setelah masa simpan berakhir, seluruh foto pada acara tersebut akan <strong>dihapus secara permanen</strong>{" "}
          dari sistem kami paling lambat <strong>7 (tujuh) hari</strong> kemudian. Penyelenggara wajib mengunduh
          seluruh foto yang dibutuhkan sebelum masa simpan berakhir. Kami tidak bertanggung jawab atas kehilangan foto
          setelah masa simpan selesai.
        </p>
      </section>

      <section className="space-y-3">
        <h2>8. Batas Tanggung Jawab</h2>
        <p>
          Layanan {COMPANY.brandName} disediakan sebagaimana adanya (&ldquo;as is&rdquo;). Kami berupaya menjaga
          ketersediaan dan keandalan layanan, namun tidak menjamin layanan bebas sepenuhnya dari gangguan jaringan,
          perangkat pengguna, atau keadaan kahar (force majeure).
        </p>
        <p>
          Sepanjang diizinkan oleh hukum yang berlaku, tanggung jawab total {COMPANY.legalName} atas setiap klaim
          yang timbul dari penggunaan layanan terbatas sebesar jumlah biaya paket yang telah dibayarkan Penyelenggara
          untuk acara yang bersangkutan.
        </p>
      </section>

      <section className="space-y-3">
        <h2>9. Perubahan Ketentuan</h2>
        <p>
          Kami dapat memperbarui Syarat &amp; Ketentuan ini dari waktu ke waktu. Untuk perubahan yang bersifat
          substansial, kami akan memberikan pemberitahuan sekurang-kurangnya <strong>14 (empat belas) hari</strong>{" "}
          sebelum perubahan berlaku melalui situs web dan/atau email Penyelenggara terdaftar. Penggunaan layanan
          setelah tanggal berlaku berarti Anda menyetujui perubahan tersebut.
        </p>
      </section>

      <section className="space-y-3">
        <h2>10. Hukum yang Berlaku dan Penyelesaian Sengketa</h2>
        <p>
          Syarat &amp; Ketentuan ini tunduk pada dan ditafsirkan berdasarkan hukum Negara Republik Indonesia. Apabila
          timbul sengketa, para pihak sepakat untuk menyelesaikannya terlebih dahulu melalui{" "}
          <strong>musyawarah untuk mufakat</strong>. Jika dalam waktu 30 (tiga puluh) hari kalender musyawarah tidak
          mencapai kesepakatan, sengketa akan diselesaikan secara final dan mengikat melalui{" "}
          <strong>Badan Arbitrase Nasional Indonesia (BANI) di Jakarta</strong> sesuai peraturan dan prosedur BANI
          yang berlaku.
        </p>
      </section>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5">
        <h3>Pertanyaan tentang Ketentuan ini?</h3>
        <p>
          Hubungi kami melalui email <a href={COMPANY.emailHref}>{COMPANY.email}</a>, WhatsApp{" "}
          <a href={COMPANY.supportWhatsappHref} target="_blank" rel="noopener noreferrer">
            {COMPANY.supportPhoneDisplay}
          </a>
          , atau lihat halaman <Link href="/kontak">Kontak</Link>.
        </p>
      </section>
    </LegalPageShell>
  );
}
