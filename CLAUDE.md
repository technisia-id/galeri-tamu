# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status repo

Sprint 1–5 sudah ada (lihat `docs/updates.md`). Auth organizer memakai Clerk (dulu Auth.js, diganti 2026-12-12).
Brief lengkap (fitur, skema DB, model bisnis, rencana 6 sprint) ada di `docs/brief.md`.

## Perintah (pnpm)

```bash
pnpm dev                      # server dev (Turbopack) di localhost:3000
pnpm build && pnpm start      # build + jalankan produksi lokal
pnpm lint                     # ESLint
pnpm typecheck                # next typegen + tsc --noEmit
pnpm test                     # semua test Vitest (lib/**/*.test.ts)
pnpm vitest run lib/slug.test.ts        # satu file test
pnpm vitest run -t "pickUniqueSlug"     # satu test berdasarkan nama
pnpm db:generate --name <nama>          # buat migrasi SQL dari db/schema.ts ke db/migrations
pnpm db:migrate               # terapkan migrasi (pakai DATABASE_URL_UNPOOLED)
pnpm db:studio                # Drizzle Studio
```

## Catatan Next.js 16 di repo ini

- Versi Next.js lebih baru dari data latih; baca `node_modules/next/dist/docs/` sebelum memakai API
  yang belum pasti (lihat `AGENTS.md`).
- `cacheComponents: true`: komponen yang membaca cookies/headers/params/DB harus berada di dalam
  `<Suspense>` (atau `"use cache"`), kalau tidak `next build` gagal. Pola yang dipakai: page
  sinkron yang membungkus komponen async di `<Suspense>`.
- `proxy.ts` (pengganti middleware): `/e/*` hanya set cookie `guest_token` (tanpa Clerk);
  `/events/*` dan `/payments/*` dilindungi `clerkMiddleware` + `auth.protect()`. User + cek
  kepemilikan tetap di `lib/session.ts` (`requireUser`, juga membuat baris `users` lokal dari
  Clerk saat pertama masuk) dan `lib/events.ts` (query selalu difilter `owner_id`).
- `ClerkProvider` hanya dipasang di layout dashboard dan `/login` (`components/auth-provider.tsx`),
  bukan root layout, supaya halaman tamu/landing tidak memuat script Clerk.
- DB dibuat lazy lewat `getDb()` agar build tidak butuh `DATABASE_URL`.
- shadcn/ui memakai style `base-nova` (Base UI, bukan Radix): untuk link bergaya tombol pakai
  `<Link className={buttonVariants()}>`, bukan `asChild`.

# Galeri Tamu — konteks proyek

## Produk
Web app untuk acara (pernikahan, wisuda, acara kantor). Tamu scan QR,
upload foto dari HP tanpa login, foto tampil di live slideshow layar acara.
Organizer mengelola event, memoderasi foto, membayar paket, dan mengunduh album.
Pasar: Indonesia. Semua teks UI berbahasa Indonesia.
MVP hanya foto; video, dashboard vendor/reseller, dan cari-wajah adalah fase 2 (jangan dibangun kecuali diminta).

## Stack (jangan ganti tanpa diminta)
- Next.js App Router, TypeScript strict, React Server Components
- Tailwind CSS + shadcn/ui
- Neon Postgres (region Singapura) + Drizzle ORM (drizzle-orm/neon-http di runtime,
  koneksi langsung untuk migrasi drizzle-kit)
- Clerk (`@clerk/nextjs`) untuk organizer (metode masuk diatur di dashboard Clerk). Tamu TIDAK login.
- Cloudflare R2 via @aws-sdk/client-s3 (presigned PUT/GET URL)
- Upstash QStash untuk job latar (proses gambar, hapus objek)
- Upstash Redis + @upstash/ratelimit untuk rate limit
- sharp untuk resize di fungsi Vercel; browser-image-compression di klien
- client-zip untuk unduh semua foto di browser
- Zod untuk semua validasi input
- Duitku POP (`createInvoice`) untuk pembayaran (QRIS, e-wallet, VA)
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
/lib       r2.ts, session.ts, plans.ts, quota.ts, qstash.ts, ratelimit.ts
/components

## Arsitektur (alur lintas file)
- **Upload:** klien kompres foto (maks 2560px) → `/api` presign (cek rate limit,
  kuota, `upload_open`; buat baris `photos` status `uploading`) → PUT langsung ke R2
  → `/api` complete (status `processing`, publish ke QStash) → `/api/jobs` memproses
  SATU foto dengan sharp: display 1600px webp + thumb 400px webp → status
  `approved` (moderasi auto) atau `pending` (manual). `process_attempts` dinaikkan;
  setelah 3 kali gagal → `failed`.
- **Slideshow:** `/e/[slug]/live` polling endpoint feed tiap 4 detik (bukan WebSocket);
  foto baru diprioritaskan; gambar dimuat dari R2 lewat CDN, bukan lewat server.
- **Unduh semua:** ZIP dibuat di browser organizer (client-zip) dari presigned GET R2;
  server tidak pernah membangun ZIP.
- **Pembayaran:** Duitku POP (`createInvoice`) → redirect ke `paymentUrl` → callback webhook `/api/webhooks/duitku` terverifikasi signature MD5 → update `payments`
  + naikkan `events.plan` dan salin `photo_limit` dari paket.
- **Cron harian:** hapus foto yang lewat `storage_expires_at` (penghapusan objek via
  QStash per item), kirim pengingat.
- Skema: tabel `events`, `photos`, `payments` + `users` (id = user ID Clerk); enum pakai
  `pgEnum`. Index `idx_event_feed (event_id, status, approved_at)` melayani feed
  slideshow dan antrean moderasi — jaga query keduanya tetap memakai index ini.
  DDL lengkap di `docs/brief.md`.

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
- Tamu diidentifikasi cookie guest_token (UUID), bukan akun. Rate limit per
  guest_token dan IP.
- Mobile-first: halaman tamu harus ringan dan jalan di Android murah, tahan sinyal
  lemah (upload per foto, retry otomatis, antrean di klien, progres per foto).
- Jangan pakai `any`. Jangan tambah dependency baru tanpa menyebut alasannya.

## Logika bisnis inti
- Batas paket ada di /lib/plans.ts sebagai satu sumber kebenaran.
  Gratis: 50 foto, 7 hari, watermark slideshow, tanpa ZIP. Basic Rp 49.000: 500 foto,
  30 hari, ZIP. Premium Rp 99.000: 3.000 foto, 1 tahun, tema premium, cover custom.
  Bayar sekali per event, tanpa langganan.
- Upload ditolak jika jumlah foto event >= photo_limit atau upload_open = false.
- moderation_mode 'auto' -> foto langsung 'approved' setelah diproses;
  'manual' -> 'pending' sampai organizer menyetujui.
- Paket hanya naik setelah callback webhook Duitku terverifikasi (signature),
  bukan dari redirect klien.

## Testing
- Vitest untuk /lib (kuota, paket, validasi webhook).
- Test untuk kuota dan pembayaran ditulis developer; AI menulis implementasi
  agar test lolos dan tidak mengubah test tanpa izin.

## Cara kerja
- Pekerjaan dibagi 6 sprint (lihat tabel di `docs/brief.md`); kerjakan hanya scope
  sprint yang diminta.
- Sebelum menulis kode, jelaskan rencana singkat dan file yang diubah.
- Akhiri dengan: ringkasan perubahan, cara menguji manual, dan TODO tersisa.
- **Uji manual ditunda sampai semua sprint (1–6) selesai** (keputusan user, 2026-12-09).
  Jangan menunggu user memverifikasi checklist sprint sebelumnya; langsung lanjut ke sprint
  berikutnya saat diminta. Tetap tulis checklist cek manual di `docs/updates.md` tiap sesi
  (dibiarkan `- [ ]`) supaya bisa diuji sekaligus di akhir, dan tetap jalankan cek otomatis
  (`pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`) sebelum melapor.

## Wajib setiap sesi (termasuk subagent)

**Saat mulai, sebelum menulis kode apa pun:**
1. Baca `docs/brief.md` sampai habis.
2. Baca `docs/updates.md` sampai habis. Cek apakah tugas yang diminta sudah dikerjakan
   (seluruhnya atau sebagian) oleh sesi sebelumnya. Jangan mengerjakan ulang yang sudah
   ada; lanjutkan dari TODO yang tercatat. Kalau ragu apakah sesuatu sudah selesai,
   cek kodenya, lalu tanyakan ke user.
3. Kalau memanggil subagent, minta subagent itu juga membaca kedua file di atas.

**Saat selesai (sebelum melapor ke user):** tambahkan satu entri baru di bagian
paling atas `docs/updates.md` (entri terbaru di atas) dengan format template di file itu:
tanggal, sprint, ringkasan perubahan, file yang diubah, checklist cek manual
(`- [ ]`, langkah konkret yang bisa diklik/dijalankan user), dan TODO/belum selesai.
Jangan menghapus atau menulis ulang entri lama; kalau checklist lama sudah diverifikasi
user, centang saja (`- [x]`).
