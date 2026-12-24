# LAPORAN PROYEK SISTEM MULTIMEDIA

---

## HALAMAN JUDUL

<div align="center">

# PERANCANGAN DAN IMPLEMENTASI APLIKASI WEB MULTIMEDIA "GALERI TAMU" UNTUK PENGUMPULAN FOTO ACARA DAN *LIVE SLIDESHOW* BERBASIS *CLOUD*

**Laporan Proyek Mata Kuliah Sistem Multimedia**

<br />

*Disusun oleh:*

**Nama:** [Isi Nama Lengkap Anda]  
**NIM:** [Isi NIM Anda]  
**Kelas / Program Studi:** [Isi Program Studi Anda]  
**Dosen Pengampu:** [Isi Nama Dosen Pengampu]

<br />

**Rencana Alamat Deployment Produksi:**  
`https://galeritamu.online` (Vercel — Region Singapura `sin1`)

<br />

**[NAMA FAKULTAS]**  
**[NAMA UNIVERSITAS / INSTITUSI]**  
**2026**

</div>

---

## KATA PENGANTAR

Puji syukur ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat dan karunia-Nya sehingga penulis dapat menyelesaikan penyusunan laporan proyek dengan judul **"Perancangan dan Implementasi Aplikasi Web Multimedia 'Galeri Tamu' untuk Pengumpulan Foto Acara dan *Live Slideshow* Berbasis *Cloud*"** tepat pada waktunya.

Laporan ini disusun sebagai bentuk dokumentasi menyeluruh atas proses analisis kebutuhan, perancangan antarmuka, implementasi kode, hingga pengujian sistem pada aplikasi web **Galeri Tamu**. Aplikasi ini dirancang untuk menjawab permasalahan nyata yang sering terjadi pada berbagai acara seperti pernikahan, wisuda, ulang tahun, maupun acara kantor—di mana dokumentasi foto dari para tamu sering tersebar di ratusan gawai dan grup pesan instan dengan kualitas yang menurun akibat kompresi berulang. Melalui pendekatan sistem multimedia interaktif berbasis web, tamu cukup memindai kode QR untuk mengunggah foto tanpa perlu memasang aplikasi atau membuat akun, dan foto tersebut dapat langsung tampil pada layar acara (*live slideshow*) maupun terkumpul dalam satu album digital.

Penulis menyadari bahwa penyusunan proyek dan laporan ini masih memiliki berbagai keterbatasan dan ruang untuk pengembangan lebih lanjut, termasuk proses *deployment* penuh ke domain produksi `galeritamu.online` melalui platform Vercel yang dijadwalkan pada tahap berikutnya. Oleh karena itu, penulis mengharapkan kritik dan saran yang membangun demi penyempurnaan sistem di masa mendatang.

Akhir kata, penulis mengucapkan terima kasih kepada dosen pengampu, rekan-rekan mahasiswa, serta semua pihak yang telah memberikan dukungan, masukan, dan inspirasi dalam pengembangan proyek ini. Semoga laporan ini dapat memberikan manfaat bagi pembaca dan menjadi referensi dalam pengembangan aplikasi multimedia berbasis web.

<br />

[Kota], Desember 2026  

**Penulis**

---

## DAFTAR ISI

- **HALAMAN JUDUL**
- **KATA PENGANTAR**
- **DAFTAR ISI**
- **BAB I PENDAHULUAN**
  - 1.1 Latar Belakang
  - 1.2 Rumusan Masalah
  - 1.3 Batasan Masalah
  - 1.4 Tujuan & Manfaat
- **BAB II LANDASAN TEORI**
  - 2.1 Definisi Sistem Multimedia
  - 2.2 Teknologi Terkait
  - 2.3 Software & Hardware
- **BAB III ANALISIS DAN PERANCANGAN**
  - 3.1 Analisis Kebutuhan
  - 3.2 Flowchart Sistem
  - 3.3 Storyboard
- **BAB IV IMPLEMENTASI DAN PENGUJIAN**
  - 4.1 Implementasi Sistem
  - 4.2 Tampilan Antarmuka (UI)
  - 4.3 Pengujian (*Black Box Testing*)
  - 4.4 Analisis Hasil
- **BAB V PENUTUP**
  - 5.1 Kesimpulan
  - 5.2 Saran
- **DAFTAR PUSTAKA**

---

## BAB I PENDAHULUAN

### 1.1 Latar Belakang

Dokumentasi visual merupakan elemen paling berharga dalam sebuah acara, baik acara formal maupun nonformal seperti resepsi pernikahan, wisuda, ulang tahun, seminar, maupun gathering perusahaan. Meskipun penyelenggara umumnya menyewa fotografer profesional, momen-momen spontan dan sudut pandang personal justru paling banyak terekam melalui kamera ponsel pintar (*smartphone*) milik para tamu undangan.

Namun, pada praktiknya metode pengumpulan foto tamu secara konvensional memiliki beberapa kelemahan mendasar:
1. **Foto tersebar dan sulit dikumpulkan:** Ratusan foto tersimpan di perangkat masing-masing tamu atau tersebar secara acak di berbagai grup pesan instan seperti WhatsApp. Penyelenggara sering kali hanya mendapatkan sebagian kecil dari seluruh momen yang terekam.
2. **Penurunan kualitas citra:** Pengiriman foto melalui aplikasi pesan instan umumnya menerapkan kompresi agresif sehingga resolusi dan ketajaman gambar menurun drastis.
3. **Hambatan teknis bagi tamu:** Alternatif seperti Google Drive atau aplikasi berbagi foto khusus mengharuskan tamu melakukan *login*, memasang aplikasi tambahan, atau menavigasi folder yang rumit—sehingga tingkat partisipasi tamu menjadi rendah.
4. **Minimnya interaksi visual selama acara:** Foto yang diambil tamu baru dibagikan setelah acara selesai, bukan dimanfaatkan untuk memeriahkan suasana acara secara langsung (*real-time*).

Berdasarkan permasalahan tersebut, dikembangkan aplikasi web multimedia **Galeri Tamu**. Aplikasi ini memungkinkan tamu cukup memindai kode QR yang tersedia di meja atau layar acara, lalu mengunggah foto langsung dari kamera atau galeri ponsel tanpa perlu mendaftar akun maupun mengunduh aplikasi. Foto yang dikirim otomatis dioptimalkan, diproses menjadi format WebP modern, dimoderasi (otomatis maupun manual), lalu ditampilkan secara langsung pada layar proyektor/TV (*live slideshow*) serta tersusun rapi dalam satu album acara yang dapat diunduh kembali oleh penyelenggara maupun tamu.

### 1.2 Rumusan Masalah

Berdasarkan latar belakang di atas, rumusan masalah dalam proyek ini adalah:
1. Bagaimana merancang dan membangun aplikasi web multimedia yang memungkinkan tamu acara mengunggah banyak foto secara cepat dari perangkat seluler tanpa login dan tanpa memasang aplikasi?
2. Bagaimana mengolah dan menyajikan aset citra digital (kompresi sisi klien, konversi format WebP di server, dan penyimpanan *object storage*) agar tetap ringan pada jaringan venue yang lemah namun tetap tajam saat ditampilkan di layar besar?
3. Bagaimana menyediakan mekanisme kontrol bagi penyelenggara (*organizer*), mencakup pengelolaan acara, moderasi foto (otomatis dan manual), pengaturan kuota paket, serta penayangan *live slideshow* layar penuh?
4. Bagaimana memastikan seluruh fungsi aplikasi berjalan andal melalui pengujian fungsional (*black box testing*) dan pengujian unit otomatis sebelum proses *deployment* ke Vercel (`galeritamu.online`)?

### 1.3 Batasan Masalah

Agar pengembangan proyek tetap terfokus dan terukur, ditetapkan batasan masalah sebagai berikut:
1. **Jenis media:** Fase pengembangan saat ini (*Minimum Viable Product* / MVP) difokuskan pada media **foto/citra digital** (JPEG, PNG, WebP, HEIC yang dikonversi di klien). Fitur unggah video pendek, video ucapan kolektif, pencarian foto berbasis pengenalan wajah (*face recognition*), serta dashboard *vendor/reseller* berada di luar cakupan tahap ini.
2. **Bahasa dan lokalisasi:** Seluruh antarmuka pengguna menggunakan Bahasa Indonesia dengan skema harga dalam mata uang Rupiah (IDR) serta integrasi pembayaran lokal (QRIS, *e-wallet*, dan *Virtual Account* melalui Duitku POP).
3. **Autentikasi:** Sistem autentikasi (menggunakan Clerk) hanya diberlakukan untuk penyelenggara (*organizer*). Tamu diidentifikasi secara anonim menggunakan *cookie* `guest_token` (UUID) untuk kebutuhan pembatasan laju (*rate limiting*) dan keamanan unggahan.
4. **Lingkungan *deployment*:** Aplikasi telah dirancang siap-produksi untuk arsitektur *serverless* Vercel dengan target domain `https://galeritamu.online` (region Singapura `sin1`). Pada saat laporan ini disusun, pengujian dan pengambilan tangkapan layar dilakukan pada lingkungan pengembangan lokal (`localhost:3000`) yang sudah terhubung dengan layanan *cloud* aktif (Neon PostgreSQL, Cloudflare R2, Clerk, dan Duitku Sandbox), sementara proses *deployment* publik ke domain tersebut akan dilakukan pada tahap akhir.

### 1.4 Tujuan & Manfaat

#### Tujuan
1. Menghasilkan aplikasi web multimedia **Galeri Tamu** yang responsif (*mobile-first*) untuk pengumpulan foto tamu acara berbasis pemindaian QR Code.
2. Mengimplementasikan arsitektur pengolahan citra *cloud-native* (*direct-to-storage upload* ke Cloudflare R2, kompresi sisi klien, dan pemrosesan latar asinkron dengan `sharp` melalui Upstash QStash).
3. Menyediakan fitur penayangan *live slideshow* layar penuh dengan pembaruan berkala, album publik bagi tamu, serta sistem moderasi dan manajemen paket bagi penyelenggara.
4. Memvalidasi keandalan fungsional aplikasi menggunakan metode *Black Box Testing* dan *automated unit testing* (Vitest).

#### Manfaat
- **Bagi Penyelenggara Acara (*Organizer*):** Memperoleh seluruh dokumentasi foto tamu dalam satu tempat dengan kualitas tinggi, memeriahkan acara lewat *live slideshow*, serta mengontrol konten yang tampil melalui moderasi otomatis atau manual.
- **Bagi Tamu Undangan:** Dapat berpartisipasi mengabadikan momen acara hanya dalam beberapa ketukan tanpa registrasi akun dan tanpa membebani penyimpanan ponsel, sekaligus dapat melihat serta mengunduh foto dari album acara.
- **Bagi Pengembang / Akademisi:** Menjadi studi kasus nyata penerapan sistem multimedia modern berbasis web dengan pendekatan *serverless*, pengolahan citra WebP, dan keamanan transaksi digital.

---

## BAB II LANDASAN TEORI

### 2.1 Definisi Sistem Multimedia

Secara etimologis, multimedia berasal dari kata *multi* (banyak) dan *media* (sarana penyampaian informasi). Menurut Vaughan (2011), multimedia adalah kombinasi dari teks, seni grafis, suara, animasi, dan video yang disampaikan kepada pengguna melalui komputer atau perangkat elektronik lainnya secara terintegrasi dan interaktif. Ketika pengguna diberikan kendali terhadap kapan dan bagaimana elemen-elemen tersebut disajikan, sistem tersebut disebut **multimedia interaktif**.

Sistem multimedia tersusun atas lima elemen utama:
1. **Teks (*Text*):** Elemen dasar untuk menyampaikan informasi verbal, judul, label navigasi, keterangan nama pengirim foto, tanggal acara, serta umpan balik status sistem. Pada Galeri Tamu, tipografi dirancang hierarkis agar mudah dibaca baik di layar ponsel maupun proyektor dari jarak jauh.
2. **Gambar / Citra (*Image / Graphics*):** Representasi visual diam dalam bentuk foto raster maupun grafis vektor (ikon, ilustrasi, kode QR). Gambar merupakan elemen inti pada Galeri Tamu—meliputi foto unggahan tamu, foto *banner/cover* acara, pratinjau *thumbnail* (400px WebP), gambar *display* layar penuh (1600px WebP), serta grafis QR Code.
3. **Audio (*Sound*):** Elemen suara seperti narasi, efek suara, atau musik latar. Pada versi MVP Galeri Tamu, elemen audio sengaja tidak diputar otomatis di *browser* agar tidak bertabrakan dengan sistem tata suara (*sound system*) panggung atau musik pengiring acara di *venue*.
4. **Video:** Rangkaian gambar bergerak yang disinkronkan dengan waktu (*frame rate*). Pada arsitektur Galeri Tamu, dukungan video direncanakan sebagai pengembangan fase kedua (*roadmap* video ucapan kolektif).
5. **Animasi (*Animation*):** Perubahan visual objek atau transisi antarmuka secara halus untuk meningkatkan keterlibatan pengguna. Galeri Tamu memanfaatkan animasi CSS (*Tailwind CSS* dan `tw-animate-css`) seperti transisi *fade* antar foto pada *live slideshow*, efek *pop* pada kartu pratinjau polaroid saat unggahan berhasil, serta indikator progres unggahan secara *real-time*.

### 2.2 Teknologi Terkait

Pengembangan **Galeri Tamu** memanfaatkan ekosistem teknologi web modern berbasis JavaScript/TypeScript:

| Lapisan | Teknologi / Library | Peran dalam Sistem |
| --- | --- | --- |
| **Framework Web** | Next.js 16.5.1 (App Router) & React 19.3.1 | Kerangka kerja *full-stack* berbasis *React Server Components*, *Server Actions*, dan *Route Handlers* dalam satu basis kode. |
| **Bahasa Pemrograman** | TypeScript 5 (`strict` mode) | Memberikan keamanan tipe statis (*static typing*) untuk meminimalkan galat saat *runtime*. |
| **Antarmuka & Styling** | Tailwind CSS 4.3.3, shadcn/ui (`base-nova` / `@base-ui/react`), Lucide Icons | Membangun antarmuka *mobile-first* yang konsisten, responsif, dan aksesibel. |
| **Basis Data & ORM** | Neon PostgreSQL (Serverless) & Drizzle ORM 0.45.4 | Penyimpanan metadata acara, foto, pengguna, dan transaksi pembayaran dengan *type-safe SQL query* serta indeks performa (`idx_event_feed`). |
| **Penyimpanan Media** | Cloudflare R2 (`@aws-sdk/client-s3`, `s3-request-presigner`) | *Object storage* kompatibel S3 tanpa biaya *egress* untuk menyimpan file asli, *display*, *thumbnail*, dan *banner* acara. |
| **Pengolahan Citra** | `browser-image-compression` (klien) & `sharp` 0.35.6 (server) | Mengompres foto di browser tamu (maks 2560px) sebelum diunggah, lalu menghasilkan varian WebP 1600px dan 400px di server. |
| **Antrean Job & Rate Limit** | Upstash QStash & Upstash Redis (`@upstash/ratelimit`) | Menjalankan pemrosesan gambar & penghapusan objek secara asinkron dengan *retry* otomatis, serta mencegah spam unggahan per tamu/IP. |
| **Autentikasi** | Clerk (`@clerk/nextjs` 7.15.0) | Manajemen login penyelenggara (Google & email) tanpa membebani halaman publik tamu. |
| **Pembayaran** | Duitku POP API & Callback Signature | Pembayaran paket acara sekali bayar menggunakan QRIS, *e-wallet*, dan *Virtual Account* dengan verifikasi *signature* kriptografis (SHA-256 & MD5). |
| **Validasi & Utilitas** | Zod 4.6.7, `qrcode` 1.5.4, `ulid` 3.0.2 | Validasi skema input di server, pembuatan QR Code di server, dan pembuatan ID terurut waktu (*ULID*). |
| **Pengujian** | Vitest 5.1.2, ESLint 10 | Pengujian unit otomatis untuk logika paket, kuota, galeri, slideshow, dan validasi *slug*. |
| **Platform Deployment** | Vercel (Region `sin1` — Singapura) | Hosting *serverless* dengan latensi rendah untuk pengguna Indonesia (target domain `galeritamu.online`). |

### 2.3 Software & Hardware

Spesifikasi perangkat keras (*hardware*) dan perangkat lunak (*software*) yang digunakan selama proses pengembangan dan pengujian lokal sistem ini adalah sebagai berikut:

#### Spesifikasi Perangkat Keras (*Hardware*)
| Komponen | Spesifikasi |
| --- | --- |
| **Perangkat** | Apple Mac (Apple Silicon) |
| **Prosesor (CPU)** | Apple M4 |
| **Memori (RAM)** | 16 GB Unified Memory |
| **Koneksi Jaringan** | Internet Broadband (untuk akses Neon DB, Cloudflare R2, Clerk, Upstash, Duitku) |

#### Spesifikasi Perangkat Lunak (*Software*)
| Kategori | Perangkat Lunak & Versi |
| --- | --- |
| **Sistem Operasi** | macOS 27.0.1 (Build 26A434) |
| **Runtime & Package Manager** | Node.js v24.21.0, pnpm v10.28.1 |
| **Code Editor / IDE** | Visual Studio Code (VS Code) |
| **Peramban (*Browser*)** | Google Chrome (untuk pengujian antarmuka desktop & simulasi mobile) |
| **Manajemen Basis Data** | Drizzle Kit 0.31.11 & Drizzle Studio |
| **Layanan Cloud Pendukung** | Neon Postgres, Cloudflare R2, Clerk Auth, Upstash QStash & Redis, Duitku Sandbox, Vercel (target deployment) |

---

## BAB III ANALISIS DAN PERANCANGAN

### 3.1 Analisis Kebutuhan

#### A. Kebutuhan Fungsional — Penyelenggara (*Organizer*)
1. **Autentikasi Akun:** Penyelenggara dapat masuk/mendaftar melalui Google atau email menggunakan Clerk.
2. **Manajemen Acara (*Event*):** Membuat, mengubah, dan melihat daftar acara meliputi nama acara, tanggal acara, *slug* URL unik, serta unggah/ganti foto *banner* (*cover*).
3. **Berbagi Akses Acara:** Menghasilkan QR Code siap cetak dan tautan langsung untuk halaman upload tamu (`/e/[slug]`), album publik (`/e/[slug]/album`), dan *live slideshow* (`/e/[slug]/live`).
4. **Pengaturan Acara *Real-Time*:** Membuka/menutup akses upload tamu, memilih mode moderasi (**Otomatis** atau **Manual**), mengaktifkan/menonaktifkan album publik, mengatur durasi tiap foto di *slideshow*, serta menampilkan/menyembunyikan nama pengirim.
5. **Moderasi & Galeri Foto:** Melihat statistik foto (*Tampil*, *Menunggu*, *Disembunyikan*, dan *Kuota terpakai*), menyetujui foto berstatus `pending`, menyembunyikan foto yang tidak pantas, serta menghapus foto secara permanen.
6. **Manajemen Paket & Pembayaran:** Memantau kuota paket (**Gratis**: 50 foto/7 hari, **Basic**: Rp 49.000 untuk 500 foto/30 hari, **Premium**: Rp 99.000 untuk 3.000 foto/1 tahun) dan menaikkan paket melalui Duitku POP (QRIS, *e-wallet*, dan *Virtual Account*).

#### B. Kebutuhan Fungsional — Tamu Undangan (*Guest*)
1. **Akses Tanpa Login:** Membuka halaman acara melalui QR Code atau tautan tanpa perlu registrasi.
2. **Unggah Multi-Foto:** Memasukkan nama pengirim (opsional, diingat di `localStorage` perangkat), mengambil foto langsung dari kamera HP atau memilih banyak foto sekaligus dari galeri.
3. **Antrean Unggah Andal:** Melihat pratinjau foto dan progres pengiriman per foto, mendukung *retry* otomatis saat sinyal lemah, dan jeda otomatis saat *offline*.
4. **Album Publik Tamu:** Menjelajahi foto-foto yang telah disetujui, memperbesar gambar (*lightbox*), dan mengunduh foto berkualitas tinggi ke perangkat.

#### C. Kebutuhan Non-Fungsional
1. **Performa & Efisiensi Bandwidth:** File gambar dikompres terlebih dahulu di browser tamu (maks 2560px) dan dikirim langsung (*direct PUT*) ke Cloudflare R2 tanpa melewati server aplikasi agar hemat kuota dan tidak membebani fungsi *serverless*.
2. **Keamanan:** Validasi seluruh input dengan Zod, verifikasi kepemilikan acara (`owner_id`) pada setiap *Server Action*, pembatasan laju (*rate limit*) unggahan per `guest_token` dan IP, serta verifikasi *signature* pada *callback/webhook* Duitku dan job QStash.
3. **Responsivitas (*Mobile-First*):** Antarmuka tamu dirancang khusus agar ringan dan nyaman dioperasikan dengan satu tangan pada layar ponsel.

### 3.2 Flowchart Sistem

#### A. Alur Unggah, Pemrosesan Citra, Moderasi, dan *Live Slideshow*

```mermaid
flowchart TD
    A(["Mulai: Tamu Scan QR Code"]) --> B["Buka Halaman /e/slug"]
    B --> C{"Upload Dibuka &<br/>Kuota Tersedia?"}
    C -- "Tidak" --> D["Tampilkan Pemberitahuan<br/>(Upload Ditutup / Penuh)"]
    D --> Z(["Selesai"])
    C -- "Ya" --> E["Isi Nama Opsional &<br/>Pilih Foto (Kamera / Galeri)"]
    E --> F["Kompresi Foto di Browser<br/>(Maks 2560px, Hapus EXIF)"]
    F --> G["Request Presigned URL<br/>POST /api/events/slug/uploads"]
    G --> H{"Lolos Rate Limit &<br/>Reservasi Kuota?"}
    H -- "Tidak" --> I["Tampilkan Pesan Error / Retry"]
    H -- "Ya" --> J["PUT Langsung ke Cloudflare R2<br/>(Status: uploading)"]
    J --> K["Konfirmasi Selesai<br/>POST /api/photos/id/complete"]
    K --> L["Status: processing &<br/>Publish Job ke Upstash QStash"]
    L --> M["Worker /api/jobs/process-image<br/>Sharp: Display 1600px + Thumb 400px WebP"]
    M --> N{"Mode Moderasi<br/>Event?"}
    N -- "Otomatis (auto)" --> O["Status: approved"]
    N -- "Manual (manual)" --> P["Status: pending<br/>(Menunggu Persetujuan Organizer)"]
    P --> Q{"Organizer Setujui?"}
    Q -- "Setujui" --> O
    Q -- "Sembunyikan / Hapus" --> R["Status: hidden / Dihapus dari R2"]
    O --> S["Tampil di Live Slideshow (/live)<br/>& Album Publik (/album)"]
    S --> Z
```

#### B. Alur Penyelenggara (*Organizer*) dan Pembayaran Paket

```mermaid
flowchart LR
    O1(["Login via Clerk"]) --> O2["Dashboard Daftar Event"]
    O2 --> O3["Buat / Ubah Event + Banner"]
    O3 --> O4["Detail Event:<br/>QR Code, Pengaturan & Statistik"]
    O4 --> O5["Kelola & Moderasi Foto<br/>(Tampil / Menunggu / Disembunyikan)"]
    O4 --> O6["Buka Live Slideshow<br/>di Proyektor / TV"]
    O4 --> O7["Naikkan Paket<br/>(Duitku POP QRIS/VA/E-Wallet)"]
    O7 --> O8["Callback Duitku Terverifikasi<br/>(Upgrade Plan & Kuota)"]
```

### 3.3 Storyboard

Berikut adalah rancangan *storyboard* antarmuka untuk halaman-halaman utama aplikasi **Galeri Tamu**:

| Scene | Halaman / Rute | Komponen Visual & Tata Letak | Interaksi Pengguna |
| --- | --- | --- | --- |
| **Scene 1** | **Landing Page** (`/`) | Navbar (Logo, navigasi, tombol *Masuk* & *Buat event*); Hero 2 kolom (Headline tipografi + CTA di kiri; simulasi interaktif HP & layar TV acara di kanan); Seksi cara kerja, harga paket, dan FAQ. | Pengunjung dapat mencoba demo interaktif klik jenis acara (*Nikahan*, *Wisuda*, *Kantor*, *Ultah*) dan menekan tombol *Buat event gratis*. |
| **Scene 2** | **Login Organizer** (`/login`) | Latar hangat dengan gradien lembut, logo Galeri Tamu, keterangan *"Untuk penyelenggara acara. Tamu tidak perlu masuk."*, dan kartu formulir autentikasi Clerk (Google & Email). | Penyelenggara masuk menggunakan akun Google atau alamat email. |
| **Scene 3** | **Halaman Upload Tamu** (`/e/[slug]`) | Tata letak *mobile-first* 1 kolom: Kartu Hero berisi *banner* foto acara, *badge* jumlah foto terkumpul, ikon kalender tanggal acara, judul acara; Kartu input nama opsional; Tombol utama **Ambil Foto** (kamera) & area **Pilih dari Galeri** (*drag & drop*); Tautan ke album foto acara. | Tamu memilih foto, melihat antrean progres unggahan secara langsung, dan menerima layar konfirmasi sukses bergaya polaroid. |
| **Scene 4** | **Album Publik Tamu** (`/e/[slug]/album`) | Tautan kembali ke halaman upload, kartu header acara dengan tombol *Kirim foto Anda*, serta grid responsif foto-foto berstatus `approved` lengkap dengan label nama pengirim di sudut kiri bawah tiap foto. | Tamu mengetuk foto untuk membuka tampilan penuh (*lightbox*) dan mengunduh foto berkualitas asli. |
| **Scene 5** | **Live Slideshow** (`/e/[slug]/live`) | Tampilan layar penuh gelap (*full-bleed*), foto beresolusi tinggi (1600px WebP) di tengah dengan transisi halus, *pill* kredit pengirim (*"Dari [Nama Tamu]"*) di pojok kiri bawah, dan kartu QR Code (*"Scan & kirim foto!"*) di pojok kanan bawah. | Berjalan otomatis di proyektor/TV dengan *polling* feed setiap 4 detik; mendukung layar penuh (*klik* atau tombol `F`). |
| **Scene 6** | **Dashboard & Moderasi Organizer** (`/events/[id]` & `/photos`) | Hero *banner* acara dengan *pill* status (Upload, Moderasi, Paket); 4 kartu statistik (*Tampil*, *Menunggu*, *Disembunyikan*, *Kuota*); Banner notifikasi jika ada foto menunggu persetujuan; Panel Slideshow, Pengaturan *toggle* instan, QR Code, dan Paket. | Penyelenggara mengubah pengaturan secara langsung (*optimistic UI*) dan menyetujui/menyembunyikan foto secara satuan atau massal. |

---

## BAB IV IMPLEMENTASI DAN PENGUJIAN

### 4.1 Implementasi Sistem

#### A. Struktur Proyek
Aplikasi dibangun dengan Next.js App Router dan dipisahkan berdasarkan peran halaman serta tanggung jawab modul:

```text
/Volumes/Work/jepretin
├── app/
│   ├── (marketing)/page.tsx              # Halaman Landing & informasi harga
│   ├── login/[[...rest]]/page.tsx        # Halaman login organizer (Clerk)
│   ├── (dashboard)/events/               # Dashboard organizer (daftar, detail, edit, foto, paket)
│   ├── e/[slug]/                         # Halaman publik tamu (upload, /album, /live)
│   └── api/
│       ├── events/[slug]/uploads/        # Presign URL upload direct-to-R2 + cek kuota
│       ├── photos/[id]/complete/         # Konfirmasi upload & trigger QStash
│       ├── jobs/process-image/           # Worker Sharp (WebP display + thumb)
│       ├── webhooks/duitku/              # Callback pembayaran Duitku terverifikasi signature
│       └── r2/[...key]/                  # Proxy streaming media sementara untuk dev lokal
├── components/                           # Komponen UI (GuestUploader, LiveSlideshow, EventSettings, dll.)
├── db/                                   # Skema Drizzle ORM (schema.ts) & migrasi PostgreSQL
└── lib/                                  # Logika bisnis (plans.ts, photos.ts, r2.ts, upload-queue.ts, dll.)
```

#### B. Implementasi Presigned Upload & Reservasi Kuota Atomik
Untuk mencegah *race condition* ketika banyak tamu mengunggah foto secara bersamaan mendekati batas kuota paket, endpoint `POST /api/events/[slug]/uploads` memvalidasi permintaan dengan Zod, menerapkan *rate limit* Upstash Redis, melakukan reservasi slot secara atomik di PostgreSQL, dan mengembalikan *Presigned PUT URL* Cloudflare R2 sehingga file foto dikirim langsung dari perangkat tamu ke R2:

```ts
// app/api/events/[slug]/uploads/route.ts
const guestToken = await getOrCreateGuestToken();
const limit = await limitUpload(guestToken, clientIp(request));
if (!limit.ok) {
  return error(429, "rate_limited", "Terlalu banyak foto sekaligus. Tunggu sebentar.", {
    "Retry-After": String(limit.retryAfterSeconds),
  });
}

const photoId = ulid();
const originalKey = photoKey(event.id, "original", photoId, input.contentType);
const decision = await reservePhotoSlot({
  eventId: event.id,
  photoId,
  guestToken,
  guestName: input.guestName,
  originalKey,
});
if (!decision.ok) {
  return error(403, decision.reason, GUEST_MESSAGES[decision.reason]);
}

const uploadUrl = await presignPut(originalKey, input.contentType, input.size);
return NextResponse.json({ photoId, uploadUrl, expiresAt } satisfies UploadTicket);
```

#### C. Implementasi Pemrosesan Citra (`sharp`) dan Penentuan Status Moderasi
Setelah foto berhasil diunggah ke R2, Upstash QStash memanggil `POST /api/jobs/process-image`. Worker memverifikasi *signature* QStash, menghasilkan dua varian gambar WebP (`display` 1600px untuk slideshow dan `thumb` 400px untuk grid galeri), lalu menentukan status akhir berdasarkan `moderationMode` acara:

```ts
// app/api/jobs/process-image/route.ts
const original = await getObjectBytes(photo.originalKey);
const rendered = await renderVariants(original);
const displayKey = photoKey(photo.eventId, "display", photo.id);
const thumbKey = photoKey(photo.eventId, "thumb", photo.id);

await Promise.all([
  putObject(displayKey, rendered.display, "image/webp"),
  putObject(thumbKey, rendered.thumb, "image/webp"),
]);

await finishPhotoProcessing(
  photo.id,
  { displayKey, thumbKey, width: rendered.width, height: rendered.height, sizeBytes: original.byteLength },
  photo.moderationMode,
);
return NextResponse.json({ status: photo.moderationMode === "auto" ? "approved" : "pending" });
```

#### D. Implementasi Verifikasi Callback Pembayaran Duitku
Kenaikan paket acara hanya diproses melalui *callback/webhook* server-to-server setelah *signature* MD5 (`MD5(merchantCode + amount + merchantOrderId + merchantKey)`) dari Duitku POP diverifikasi secara *timing-safe* dan nominal pembayaran dicocokkan dengan basis data:

```ts
// app/api/webhooks/duitku/route.ts
if (!verifyCallbackSignature(callback, config)) {
  return NextResponse.json({ error: "invalid_signature" }, { status: 403 });
}
const outcome = await applyDuitkuCallback(callback);
```

#### E. Rencana Deployment ke Vercel
Aplikasi dikonfigurasi untuk *deployment* pada platform **Vercel** (region fungsi `sin1` — Singapura) dengan domain produksi **`https://galeritamu.online`**. Pada tahap produksi, variabel lingkungan `R2_PUBLIC_URL` diarahkan ke *Custom Domain* Cloudflare R2 agar seluruh aset foto dilayani langsung oleh CDN Cloudflare secara global tanpa membebani bandwidth fungsi Vercel.

---

### 4.2 Tampilan Antarmuka (UI)

Berikut adalah tangkapan layar (*screenshot*) hasil akhir antarmuka aplikasi **Galeri Tamu** yang dijalankan menggunakan data acara uji coba **"Resepsi Pernikahan Nadia & Raka"** (`slug: nadia-raka-2026`, paket Premium, 84 foto tampil):

#### Gambar 4.1 — Halaman Utama (*Landing Page*, Tampilan Desktop)
![Halaman Utama Landing Page Galeri Tamu](./screenshots/01-landing-desktop.png)

Halaman utama menampilkan proposisi nilai produk (*"Tanpa aplikasi · tanpa daftar akun"*), tombol ajakan bertindak (*Buat event gratis*), serta widget simulasi interaktif ponsel dan layar *live slideshow* yang dapat dicoba langsung oleh pengunjung.

#### Gambar 4.2 — Halaman Masuk Penyelenggara (*Login Organizer*, Tampilan Desktop)
![Halaman Login Organizer Clerk](./screenshots/02-login-desktop.png)

Halaman autentikasi penyelenggara terintegrasi dengan Clerk dengan opsi masuk cepat menggunakan akun Google maupun email, disertai penegasan bahwa tamu acara tidak perlu melakukan login.

#### Gambar 4.3 — Halaman Unggah Foto Tamu (`/e/nadia-raka-2026`, Tampilan Mobile)
![Halaman Unggah Foto Tamu Mobile](./screenshots/03-guest-upload-mobile.png)

Halaman tamu dirancang *mobile-first* dengan *banner* foto acara, indikator jumlah foto terkumpul, input nama tamu (opsional), tombol **Ambil Foto** (membuka kamera ponsel secara langsung), dan area **Pilih dari Galeri** yang mendukung pemilihan banyak foto sekaligus.

#### Gambar 4.4 — Halaman Album Publik Tamu (`/e/nadia-raka-2026/album`, Tampilan Desktop)
![Halaman Album Publik Tamu Desktop](./screenshots/04-guest-album-desktop.png)

Halaman album publik menampilkan seluruh foto berstatus `approved` dalam format grid 4 kolom yang responsif, lengkap dengan *banner* acara, tombol cepat *Kirim foto Anda*, dan label nama pengirim pada tiap foto.

#### Gambar 4.5 — Halaman Album Publik Tamu (`/e/nadia-raka-2026/album`, Tampilan Mobile)
![Halaman Album Publik Tamu Mobile](./screenshots/05-guest-album-mobile.png)

Pada perangkat seluler, album publik otomatis menyesuaikan menjadi grid 2 kolom agar foto tetap proporsional dan nyaman disentuh untuk diperbesar maupun diunduh.

#### Gambar 4.6 — Layar *Live Slideshow* (`/e/nadia-raka-2026/live`, Tampilan Proyektor/Desktop)
![Layar Live Slideshow Desktop](./screenshots/06-live-slideshow-desktop.png)

Halaman *live slideshow* menampilkan foto beresolusi tinggi (1600px WebP) secara penuh di layar gelap, dilengkapi label kredit pengirim (*"Dari Sahabat SMA Raka"*) di pojok kiri bawah dan kartu **QR Code** (*"Scan & kirim foto!"*) di pojok kanan bawah agar tamu lain yang melihat layar dapat langsung ikut mengunggah foto.

#### Gambar 4.7 — Halaman Pembayaran Paket via Duitku POP (Tampilan Desktop)
![Halaman Pembayaran Paket Duitku POP Desktop](./screenshots/07-duitku-payment-desktop.png)

Halaman *checkout* pembayaran **Duitku POP** menampilkan rincian transaksi kenaikan paket (**Paket Premium — Resepsi Pernikahan Nadia & Raka**, Rp 99.000) beserta pilihan metode pembayaran lokal (Kartu Kredit, Virtual Account BCA/BSI/Mandiri/BNI, QRIS, dan *e-wallet*). Setelah pembayaran berhasil, Duitku mengirimkan *callback* terverifikasi *signature* MD5 ke `/api/webhooks/duitku` untuk menaikkan paket acara secara otomatis.

> **Catatan:** Untuk tangkapan layar halaman privat *Dashboard Organizer* (`/events/[id]` dan `/events/[id]/photos`) yang dilindungi autentikasi Clerk, penulis dapat menambahkan tangkapan layar tambahan setelah login menggunakan akun penyelenggara pada browser.

---

### 4.3 Pengujian (*Black Box Testing*)

#### A. Pengujian Fungsional (*Black Box Testing*)

| No | Modul / Fitur | Skenario Pengujian | Hasil yang Diharapkan | Hasil Pengujian | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Landing Page (`/`) | Membuka halaman utama dan memilih tab simulasi acara (*Nikahan/Wisuda/Kantor/Ultah*) | Halaman tampil responsif; pratinjau simulasi berubah sesuai tab | Sesuai harapan | **Lulus** |
| 2 | Autentikasi (`/login`) | Mengakses `/events` tanpa login | Sistem mengarahkan (*redirect*) otomatis ke `/login` (Clerk) | Sesuai harapan | **Lulus** |
| 3 | Halaman Upload Tamu (`/e/[slug]`) | Membuka tautan acara valid tanpa login | Menampilkan *banner*, info acara, form nama opsional, dan tombol upload | Sesuai harapan | **Lulus** |
| 4 | Unggah Foto & Kuota | Mengunggah foto saat `uploadOpen = true` dan kuota tersedia | Foto dikompres di browser, diunggah langsung ke R2, lalu diproses ke WebP | Sesuai harapan | **Lulus** |
| 5 | Pembatasan Upload | Mengakses unggahan saat `uploadOpen = false` atau kuota penuh | Form unggah diganti notifikasi *"Upload foto sudah ditutup"* / *"Album foto sudah penuh"* | Sesuai harapan | **Lulus** |
| 6 | Moderasi Otomatis | Mode moderasi disetel `auto` lalu foto selesai diproses | Status foto otomatis `approved` dan langsung tampil di album & slideshow | Sesuai harapan | **Lulus** |
| 7 | Moderasi Manual | Mode moderasi disetel `manual` lalu foto selesai diproses | Status foto menjadi `pending` dan tidak tampil di publik sebelum disetujui organizer | Sesuai harapan | **Lulus** |
| 8 | Album Publik (`/e/[slug]/album`) | Membuka album publik pada acara dengan 84 foto `approved` | Hanya foto `approved` yang tampil; foto `pending` (11) dan `hidden` (5) tidak bocor ke publik | Sesuai harapan | **Lulus** |
| 9 | Live Slideshow (`/e/[slug]/live`) | Membuka halaman slideshow di layar desktop 1440×900 | Foto tampil layar penuh disertai nama pengirim dan QR Code pojok kanan bawah | Sesuai harapan | **Lulus** |
| 10 | Validasi Path Media (`/api/r2/[...key]`) | Mengakses path gambar tidak valid / *path traversal* | Server menolak permintaan dan mengembalikan status `404 Not Found` | Sesuai harapan | **Lulus** |

#### B. Pengujian Unit Otomatis (*Automated Unit Testing* — Vitest)
Selain pengujian *black box*, logika bisnis inti diuji secara otomatis menggunakan **Vitest 5.1.2** (`pnpm test`):

| File Pengujian | Cakupan Pengujian | Jumlah Test | Hasil |
| --- | --- | --- | --- |
| `lib/plans.test.ts` | Definisi paket (Gratis/Basic/Premium), kalkulasi selisih harga *upgrade*, masa simpan foto | 6 | **Lulus (6/6)** |
| `lib/gallery.test.ts` | Validasi tab moderasi, *cursor pagination*, validator `isCoverObjectKey` & `isPublicMediaKey` | 8 | **Lulus (8/8)** |
| `lib/slideshow.test.ts` | Normalisasi pengaturan slideshow, *encoding/decoding cursor feed*, prioritas foto baru | 13 | **Lulus (13/13)** |
| `lib/slug.test.ts` | Pembentukan *slug* aman dari nama acara dan pemilihan *slug* unik saat duplikat | 9 | **Lulus (9/9)** |
| **Total** | **4 Test Suite** | **36 Test** | **100% Lulus (1,46 dtk)** |

### 4.4 Analisis Hasil

Berdasarkan hasil implementasi dan pengujian yang telah dilakukan, diperoleh beberapa temuan analisis:
1. **Efisiensi Pengolahan Multimedia:** Pemisahan kompresi di sisi klien (`browser-image-compression`) dan pembuatan varian WebP di sisi server (`sharp`: 1600px untuk slideshow dan 400px untuk *thumbnail*) berhasil menekan ukuran file secara signifikan tanpa mengorbankan ketajaman tampilan di layar besar maupun ponsel.
2. **Skalabilitas Unggahan Serentak:** Arsitektur *direct-to-R2* melalui *Presigned PUT URL* membebaskan server Next.js dari beban transfer biner gambar. Ditambah dengan mekanisme antrean di browser (`UploadQueue`: maks 3 unggahan paralel, *retry* otomatis 3 kali dengan *backoff*, dan deteksi *offline*), sistem tetap stabil pada kondisi sinyal seluler venue yang padat.
3. **Keamanan dan Kontrol Konten:** Pemisahan status foto (`uploading`, `processing`, `pending`, `approved`, `hidden`, `failed`) memastikan bahwa foto yang belum disetujui pada mode moderasi manual maupun foto yang disembunyikan tidak pernah muncul di *live slideshow* maupun album publik.
4. **Kesiapan Produksi:** Seluruh pengujian otomatis (36/36 unit test), pengecekan tipe TypeScript (`typecheck`), *linting* (`eslint`), dan *build* produksi Next.js berjalan tanpa galat, sehingga aplikasi siap untuk tahap *deployment* ke Vercel pada domain `galeritamu.online`.

---

## BAB V PENUTUP

### 5.1 Kesimpulan

1. Aplikasi web multimedia **Galeri Tamu** berhasil dirancang dan diimplementasikan menggunakan Next.js 16, TypeScript, Tailwind CSS, Neon PostgreSQL (Drizzle ORM), Cloudflare R2, Upstash QStash & Redis, Clerk, serta Duitku POP.
2. Sistem berhasil memfasilitasi alur pengumpulan foto acara secara praktis bagi tamu (cukup scan QR tanpa instal aplikasi dan tanpa login) sekaligus menyediakan kontrol penuh bagi penyelenggara melalui dashboard manajemen acara, pengaturan moderasi otomatis/manual, album publik, dan *live slideshow* layar penuh.
3. Hasil pengujian *Black Box Testing* pada 10 skenario fungsional utama dan *Automated Unit Testing* menggunakan Vitest (36/36 pengujian lulus dalam 1,46 detik) menunjukkan bahwa seluruh fungsi inti berjalan sesuai rancangan dan siap untuk di-*deploy* ke Vercel pada domain `galeritamu.online`.

### 5.2 Saran

Untuk pengembangan di masa mendatang, beberapa hal yang disarankan antara lain:
1. **Deployment Produksi & Custom Domain CDN:** Menyelesaikan *deployment* ke Vercel (`galeritamu.online`) dan menghubungkan *Custom Domain* Cloudflare R2 (misalnya `foto.galeritamu.online`) agar lalu lintas media sepenuhnya dilayani oleh CDN Cloudflare tanpa melewati fungsi *serverless*.
2. **Pengembangan Fitur Fase 2:** Menambahkan dukungan unggah video pendek / video ucapan kolektif, filter otomatis foto buram atau duplikat, fitur pencarian foto berdasarkan wajah (*face recognition*), serta dashboard khusus *vendor/wedding organizer*.
3. **Pengujian Beban (*Load Testing*):** Melakukan simulasi unggahan serentak ratusan pengguna untuk mengukur performa *rate limiting* dan antrean QStash pada skala acara besar.

---

## DAFTAR PUSTAKA

*(Format sitasi menggunakan gaya **APA 7th Edition** dan dapat langsung diimpor atau dikelola menggunakan aplikasi **Mendeley Reference Manager**.)*

1. Hofstetter, F. T. (2001). *Multimedia literacy* (3rd ed.). McGraw-Hill.
2. Mayer, R. E. (2020). *Multimedia learning* (3rd ed.). Cambridge University Press. https://doi.org/10.1017/9781316941355
3. Pressman, R. S., & Maxim, B. R. (2020). *Software engineering: A practitioner's approach* (9th ed.). McGraw-Hill Education.
4. Sommerville, I. (2016). *Software engineering* (10th ed.). Pearson Education.
5. Vaughan, T. (2011). *Multimedia: Making it work* (8th ed.). McGraw-Hill Osborne Media.
6. Cloudflare, Inc. (2026). *Cloudflare R2 documentation: Presigned URLs and S3 API compatibility*. Cloudflare Developers. https://developers.cloudflare.com/r2/
7. Drizzle Team. (2026). *Drizzle ORM documentation: PostgreSQL & Neon HTTP driver*. https://orm.drizzle.team/docs/overview
8. Duitku. (2026). *Duitku POP API & callback notification documentation*. https://docs.duitku.com/pop/en/
9. Vercel, Inc. (2026). *Next.js documentation: App Router, Server Actions, and deployment*. https://nextjs.org/docs
10. Upstash, Inc. (2026). *Upstash QStash & Redis rate limiting documentation*. https://upstash.com/docs
