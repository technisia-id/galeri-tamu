# Brief Produk — Galeri Foto Tamu Event

Dec 9, 2026 · @Felix

## Ringkasan Produk

Galeri Tamu (nama kerja) adalah web app tempat tamu acara scan QR, upload foto dari HP tanpa instal aplikasi dan tanpa login, lalu foto tampil langsung sebagai slideshow di layar acara. Setelah acara, penyelenggara mendapat satu album berisi semua foto tamu.

**Masalah:** foto tamu tersebar di ratusan HP dan grup WA. Pengantin atau panitia jarang mendapat semuanya, dan kualitasnya turun karena kompresi WA.

**Target pengguna**

| Peran | Siapa | Yang dibutuhkan |
| --- | --- | --- |
| Organizer | Pasangan pengantin, panitia wisuda/kantor/ulang tahun | Semua foto terkumpul, slideshow seru saat acara |
| Tamu | Siapa saja dengan HP | Upload dalam 3 ketukan, tanpa daftar akun |
| Vendor (fase 2) | WO, fotografer, vendor undangan digital | Fitur tambahan yang bisa dijual ulang ke klien |

**Positioning:** fitur intinya sudah umum di luar negeri (Kululu, Wedibox, Weddies, dll). Pembeda produk ini adalah lokalisasi: harga rupiah dan QRIS, bahasa Indonesia, tahan untuk resepsi ratusan sampai ribuan tamu dengan sinyal venue yang lemah, dan dijual lewat vendor lokal. Fase berikutnya digabung dengan video ucapan kolektif menjadi paket kenang-kenangan acara.

## Fitur dan Alur Pengguna

MVP fokus ke foto saja; video, reseller, dan fitur AI masuk setelah ada pengguna berbayar.

| Fitur | MVP | Nanti |
| --- | --- | --- |
| Buat event (nama, tanggal, cover, slug) | Ya |  |
| QR code + poster QR siap cetak (PDF) | Ya | Template poster lebih banyak |
| Upload tamu tanpa login (nama opsional, multi-foto) | Ya |  |
| Kompresi foto di browser sebelum upload | Ya |  |
| Album organizer (grid, sembunyikan, hapus) | Ya |  |
| Moderasi: auto-tampil atau persetujuan manual | Ya | Filter otomatis blur/duplikat |
| Live slideshow layar penuh (foto baru diprioritaskan) | Ya | Tema dan transisi premium |
| Album publik untuk tamu (lihat dan unduh) | Ya |  |
| Paket dan pembayaran QRIS/e-wallet | Ya |  |
| Unduh semua foto (ZIP) | Ya |  |
| Upload video pendek |  | Ya |
| Dashboard vendor/reseller (kredit event, white-label) |  | Ya |
| Cari foto berdasarkan wajah |  | Ya |
| Integrasi video ucapan kolektif |  | Ya |

**Alur organizer**

1. Daftar/login, lalu buat event dan pilih paket (gratis atau berbayar).
2. Unduh poster QR, cetak, taruh di meja dan pintu masuk.
3. Saat acara, buka halaman slideshow di laptop yang tersambung ke proyektor/TV.
4. Pantau dan moderasi foto dari HP.
5. Setelah acara, unduh semua foto (ZIP) atau bagikan link album ke tamu.

**Alur tamu**

1. Scan QR, halaman event terbuka di browser.
2. Isi nama (opsional, diingat di perangkat), pilih foto dari kamera atau galeri.
3. Foto dikompres di HP, diupload dengan progres per foto, lalu muncul di slideshow.

## Arsitektur dan Tech Stack

&#91;embedded content: arsitektur Galeri Tamu · alur upload, slideshow, pembayaran\]

Server Next.js di Vercel hanya membuat presigned URL dan mencatat metadata; file foto berjalan dari HP tamu langsung ke R2. Setelah upload selesai, QStash memanggil endpoint proses gambar (dengan retry otomatis) untuk membuat versi display dan thumbnail. Layar acara memuat gambar dari R2 lewat CDN, jadi lonjakan upload saat resepsi tidak membebani server.

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Framework | Next.js App Router + TypeScript | Satu codebase untuk dashboard, halaman tamu, dan API |
| UI | Tailwind CSS + shadcn/ui | Cepat dibangun, mobile-first |
| Database | Neon Postgres (region Singapura) + Drizzle ORM | Gratis 1 GB per project, tidak dijeda permanen saat sepi |
| Auth | Auth.js (Google + magic link) | Hanya organizer yang login |
| Storage | Cloudflare R2 | Tanpa biaya egress, cocok untuk banyak gambar |
| Job latar | Upstash QStash | Memanggil endpoint proses gambar dengan retry, cocok untuk serverless |
| Rate limit | Upstash Redis + @upstash/ratelimit | Redis lewat HTTP, jalan di fungsi serverless |
| Gambar | browser-image-compression (klien), sharp (fungsi Vercel) | Hemat kuota tamu dan storage |
| Unduh semua | client-zip di browser | ZIP dibuat di perangkat organizer langsung dari R2, tanpa batas waktu fungsi |
| Terjadwal | Vercel Cron (harian) | Hapus foto kedaluwarsa, kirim pengingat |
| Pembayaran | Midtrans Snap | QRIS, e-wallet, VA dalam satu integrasi |
| Deploy | Vercel, region fungsi sin1 (Singapura) | Dekat dengan database Neon dan pengguna Indonesia |

Slideshow memakai polling tiap 4 detik, bukan WebSocket: cukup untuk acara, dan fungsi serverless tidak cocok untuk koneksi permanen. Paket Hobby Vercel hanya untuk penggunaan pribadi non-komersial ([sumber](https://vercel.com/docs/plans/hobby)), jadi pindah ke Pro saat mulai menerima pembayaran.

## Skema Database (Neon Postgres + Drizzle ORM)

File foto tidak disimpan di database; database hanya menyimpan key objek di R2. Enum memakai `pgEnum` Drizzle, tabel auth mengikuti adapter Auth.js, dan koneksi dari Vercel memakai driver serverless Neon (`drizzle-orm/neon-http`).

```sql
-- enum (pgEnum)
plan_t          AS ENUM ('free','basic','premium')
moderation_t    AS ENUM ('auto','manual')
photo_status_t  AS ENUM ('uploading','processing','pending','approved','hidden','failed')
payment_t       AS ENUM ('pending','paid','expired','failed')

events (
  id                 TEXT PK,              -- ULID
  owner_id           TEXT FK users,
  name               VARCHAR(120),
  slug               VARCHAR(60) UNIQUE,   -- dipakai di URL /e/[slug]
  event_date         DATE,
  cover_key          TEXT NULL,
  plan               plan_t DEFAULT 'free',
  photo_limit        INTEGER,              -- disalin dari paket saat bayar
  moderation_mode    moderation_t DEFAULT 'auto',
  upload_open        BOOLEAN DEFAULT TRUE,
  storage_expires_at TIMESTAMPTZ,
  slideshow_settings JSONB,                -- interval, tema, tampilkan nama
  created_at         TIMESTAMPTZ DEFAULT now()
)

photos (
  id               TEXT PK,
  event_id         TEXT FK events,
  guest_token      UUID,                 -- dari cookie tamu
  guest_name       VARCHAR(60) NULL,
  original_key     TEXT,                 -- hasil kompresi browser, maks 2560px
  display_key      TEXT NULL,            -- 1600px webp untuk slideshow
  thumb_key        TEXT NULL,            -- 400px webp untuk grid
  width INTEGER, height INTEGER, size_bytes INTEGER,
  status           photo_status_t,
  process_attempts SMALLINT DEFAULT 0,
  uploaded_at      TIMESTAMPTZ,
  approved_at      TIMESTAMPTZ NULL,
  INDEX idx_event_feed (event_id, status, approved_at)
)

payments (
  id            TEXT PK,
  event_id      TEXT FK events,
  user_id       TEXT FK users,
  plan          plan_t,
  amount        INTEGER,                 -- rupiah
  provider      VARCHAR(20),             -- midtrans
  provider_ref  VARCHAR(100) UNIQUE,
  status        payment_t,
  paid_at       TIMESTAMPTZ NULL,
  raw_payload   JSONB
)
```

Index `idx_event_feed` melayani dua query terpanas: feed slideshow (foto approved terbaru per event) dan antrean moderasi.

## Model Bisnis dan Risiko

Bayar sekali per event, tanpa langganan. Harga di bawah ini hipotesis awal untuk diuji ke 5–10 calon pembeli pertama.

| Paket | Harga | Batas foto | Simpan | Lainnya |
| --- | --- | --- | --- | --- |
| Gratis | Rp 0 | 50 | 7 hari | Watermark di slideshow, tanpa ZIP |
| Basic | Rp 49.000 | 500 | 30 hari | Tanpa watermark, unduh ZIP |
| Premium | Rp 99.000 | 3.000 | 1 tahun | Tema premium, cover custom |
| Vendor (fase 2) | Kredit event, harga grosir | Sesuai paket | Sesuai paket | White-label logo vendor |

**Biaya utama:** storage R2 (tanpa biaya egress) dan Vercel Pro begitu produk mulai dijual. Neon, Upstash Redis, dan QStash bisa dimulai dari paket gratis; pantau kuotanya saat pengguna bertambah.

**Risiko dan mitigasi**

| Risiko | Mitigasi |
| --- | --- |
| Sinyal venue lemah, upload gagal | Kompresi di browser, upload per foto dengan retry otomatis, antrean upload di sisi klien |
| Foto tidak pantas tampil di layar | Mode moderasi manual, tombol sembunyikan cepat dari HP organizer |
| Lonjakan ratusan tamu upload bersamaan | Upload langsung ke R2 via presigned URL, server hanya mencatat metadata |
| Proses gambar gagal di fungsi serverless | Satu panggilan memproses satu foto, QStash mengulang otomatis, foto ditandai failed setelah 3 kali |
| ZIP ribuan foto melebihi batas waktu fungsi | ZIP dibuat di browser organizer langsung dari R2, server tidak terlibat |
| Cold start Neon setelah lama sepi | Query pertama sedikit lambat; selama acara database tetap aktif karena polling slideshow |
| Pesaing global masuk dengan harga rupiah | Kecepatan distribusi lewat vendor lokal, bundel dengan video ucapan |
| Penyalahgunaan link upload | Rate limit per guest\_token dan IP, batas foto per event, organizer bisa menutup upload |

## Brief untuk AI Coding Assistant

Simpan blok di bawah sebagai `CLAUDE.md` (atau `.cursorrules` / `AGENTS.md`) di root repo. AI membaca file ini di setiap sesi, jadi prompt sprint cukup menyebut tugasnya.

```markdown
# Galeri Tamu — konteks proyek

## Produk
Web app untuk acara (pernikahan, wisuda, acara kantor). Tamu scan QR,
upload foto dari HP tanpa login, foto tampil di live slideshow layar acara.
Organizer mengelola event, memoderasi foto, membayar paket, dan mengunduh album.
Pasar: Indonesia. Semua teks UI berbahasa Indonesia.

## Stack (jangan ganti tanpa diminta)
- Next.js App Router, TypeScript strict, React Server Components
- Tailwind CSS + shadcn/ui
- Neon Postgres + Drizzle ORM (drizzle-orm/neon-http di runtime,
  koneksi langsung untuk migrasi drizzle-kit)
- Auth.js untuk organizer (Google + email magic link). Tamu TIDAK login.
- Cloudflare R2 via @aws-sdk/client-s3 (presigned PUT/GET URL)
- Upstash QStash untuk job latar (proses gambar, hapus objek)
- Upstash Redis + @upstash/ratelimit untuk rate limit
- sharp untuk resize di fungsi Vercel; browser-image-compression di klien
- client-zip untuk unduh semua foto di browser
- Zod untuk semua validasi input
- Midtrans Snap untuk pembayaran (QRIS, e-wallet)
- Deploy: Vercel, region fungsi sin1. Vercel Cron untuk tugas harian.

## Struktur folder
/app
  /(marketing)          landing, harga
  /(dashboard)/events   halaman organizer
  /e/[slug]             halaman upload tamu (publik)
  /e/[slug]/live        slideshow layar penuh (publik, read-only)
  /e/[slug]/album       album untuk tamu
  /api                  presign, complete, feed, webhooks
  /api/jobs             endpoint yang dipanggil QStash
  /api/cron             endpoint Vercel Cron
/db        schema.ts, index.ts, migrations
/lib       r2.ts, auth.ts, plans.ts, quota.ts, qstash.ts, ratelimit.ts
/components

## Aturan
- Server Component secara default; "use client" hanya untuk interaksi.
- Mutasi organizer lewat Server Actions; endpoint publik tamu lewat route handler.
- Setiap action/handler: validasi Zod, cek kepemilikan event, cek kuota paket.
- File TIDAK pernah lewat server Next.js: klien upload langsung ke R2.
- Semua kode server berjalan sebagai fungsi Vercel: tidak ada proses yang
  berjalan terus, tidak ada setInterval di server, tiap request selesai cepat.
- Pekerjaan berat dipecah per item dan dijalankan lewat QStash.
  Endpoint /api/jobs wajib verifikasi signature QStash dan idempoten.
- Endpoint /api/cron wajib cek header Authorization dengan CRON_SECRET.
- Key R2: events/{eventId}/{original|display|thumb}/{photoId}.webp
- ID memakai ULID. Waktu disimpan UTC (timestamptz), ditampilkan Asia/Jakarta.
- Tamu diidentifikasi cookie guest_token (UUID), bukan akun.
- Mobile-first: halaman tamu harus ringan dan jalan di Android murah.
- Jangan pakai `any`. Jangan tambah dependency baru tanpa menyebut alasannya.

## Logika bisnis inti
- Batas paket ada di /lib/plans.ts sebagai satu sumber kebenaran.
- Upload ditolak jika jumlah foto event >= photo_limit atau upload_open = false.
- moderation_mode 'auto' -> foto langsung 'approved' setelah diproses;
  'manual' -> 'pending' sampai organizer menyetujui.
- Paket hanya naik setelah webhook Midtrans terverifikasi (signature),
  bukan dari redirect klien.

## Testing
- Vitest untuk /lib (kuota, paket, validasi webhook).
- Test untuk kuota dan pembayaran ditulis developer; AI menulis implementasi
  agar test lolos dan tidak mengubah test tanpa izin.

## Cara kerja
- Sebelum menulis kode, jelaskan rencana singkat dan file yang diubah.
- Kerjakan hanya scope sprint yang diminta.
- Akhiri dengan: ringkasan perubahan, cara menguji manual, dan TODO tersisa.
```

## Rencana Sprint dan Prompt

Enam sprint satu mingguan sampai MVP siap jual. Tiap prompt ditempel ke AI setelah `CLAUDE.md` ada di repo; review diff sebelum menerima.

| Sprint | Fokus | Selesai jika |
| --- | --- | --- |
| 1 | Fondasi: setup, Neon, auth, CRUD event, QR, deploy awal Vercel | Organizer bisa membuat event dan mengunduh QR di URL Vercel |
| 2 | Upload tamu ke R2 + proses gambar lewat QStash | Tamu upload 10 foto dari HP, thumbnail terbentuk |
| 3 | Album organizer + moderasi + album tamu | Organizer menyembunyikan/menyetujui foto dari HP |
| 4 | Live slideshow | Foto baru tampil di layar dalam 10 detik |
| 5 | Paket, kuota, pembayaran Midtrans | Bayar QRIS menaikkan paket lewat webhook |
| 6 | ZIP di browser, poster PDF, cron, hardening, rilis | Uji 200 upload serentak lolos, produksi live |


