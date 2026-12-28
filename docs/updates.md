# Catatan Update

Log pekerjaan tiap sesi AI. Entri terbaru di paling atas. Baca file ini sebelum mulai
kerja agar tidak ada pekerjaan yang dobel (lihat aturan di `CLAUDE.md`).

<!--
Template entri (salin ke bawah garis ini, isi, entri terbaru di atas):

## YYYY-MM-DD — Sprint N: <judul singkat>

**Ringkasan:** apa yang dikerjakan dan kenapa.

**File diubah:**
- `path/ke/file` — perubahan singkat

**Checklist cek manual:**
- [ ] Langkah konkret yang bisa user lakukan untuk memverifikasi (URL, tombol, perintah, hasil yang diharapkan)

**TODO / belum selesai:**
- Hal yang tersisa, bug yang diketahui, keputusan yang menunggu user
-->

---

## 2026-12-28 — Tombol Tanya CS WhatsApp (melayang & navigasi dashboard) + hardening autentikasi Clerk

**Ringkasan:**
1. **Tombol "Tanya CS" WhatsApp melayang (`components/floating-whatsapp.tsx`):** Mengambil nomor resmi dari `lib/company.ts` (`0851-1725-7123` / `https://wa.me/6285117257123`) lewat helper `supportWhatsappUrl(message)`. Dipasang di halaman marketing/legal, demo, login, dan dashboard (sengaja tidak dipasang di `/e/[slug]` agar tidak mengganggu tamu maupun layar slideshow).
2. **Tombol CS di navigasi dashboard (`app/(dashboard)/layout.tsx`):** Menambahkan tombol "Bingung? Tanya CS di WA" (responsif: label penuh di layar besar, "Tanya CS" di tablet, ikon di layar kecil) di header dashboard menuju WhatsApp CS.
3. **Perbaikan & hardening autentikasi Clerk (mengadaptasi pola `dikasirin-dashboard`):**
   - **Sesi Clerk basi pada Server Action (`proxy.ts`, `lib/session-recovery.ts`, `components/session-recovery.tsx`):** Request Server Action dashboard (`POST` + header `next-action`) yang datang dengan token 60 detik kedaluwarsa kini dijawab `401` JSON + header `x-galeritamu-auth: expired` (bukan 404 HTML dari `auth.protect()`). `SessionRecovery` memperbarui token Clerk secara otomatis lalu mengulang aksi sekali; jika sesi memang habis, muncul dialog "Sesi login berakhir" dengan tombol "Masuk lagi".
   - **Pemutus putaran login & pencegahan loop (`components/login-guard.tsx`, `lib/session.ts`, `proxy.ts`):** Menambahkan dukungan `?session_reset=1` (dipakai saat `currentUser()` gagal meski JWT masih ada), memblokir `redirect_url` menuju `/login`, dan menghentikan loop `/login ⇄ /events` setelah >3 pengalihan dalam 60 detik dengan layar pemulihan ("Keluar & masuk ulang").
   - **Deteksi browser dalam aplikasi & gagal muat Clerk (`components/auth-environment-hint.tsx`, `lib/auth-errors.ts`):** Memberi peringatan saat dibuka dari WhatsApp/Instagram/TikTok/WebView dengan tombol "Buka di Chrome" (Android) dan "Salin tautan", serta fallback bila script Clerk belum termuat dalam 10 detik.
   - **Dukungan `frontendApiProxy` (`/__clerk`) di `proxy.ts` & `.env.example`:** Siap diaktifkan di produksi lewat `NEXT_PUBLIC_CLERK_PROXY_URL` untuk menghindari blokir ISP/Safari terhadap subdomain `clerk.<domain>`.
   - **Error boundary (`app/error.tsx`, `app/global-error.tsx`):** Menangani error runtime/auth dengan tombol "Coba lagi", "Masuk ulang", dan tautan CS WhatsApp.

**File diubah:**
- `lib/company.ts` — tambah helper `supportWhatsappUrl`
- `components/floating-whatsapp.tsx` (baru) — tombol melayang "Tanya CS" + `WhatsappIcon`
- `app/(marketing)/layout.tsx`, `app/demo/layout.tsx`, `app/login/layout.tsx` — pasang `FloatingWhatsapp`
- `app/(dashboard)/layout.tsx` — tambah tombol "Bingung? Tanya CS di WA" di header, `FloatingWhatsapp`, dan `SessionRecovery`
- `lib/auth-errors.ts` (baru) — deteksi in-app browser & Android Chrome intent URL
- `lib/session-recovery.ts` (baru) — `withSessionRecovery`, `safeRedirectPath`, pemutus putaran login
- `lib/session-recovery.test.ts` (baru) — unit test helper auth & session recovery
- `components/auth-environment-hint.tsx` (baru) — peringatan in-app browser & timeout muat Clerk
- `components/login-guard.tsx` (baru) — pemutus putaran login & reset sesi di `/login`
- `components/session-recovery.tsx` (baru) — pemulihan token otomatis + dialog sesi berakhir di dashboard
- `app/login/[[...rest]]/page.tsx` — pakai `LoginGuard`
- `proxy.ts` — 401 JSON untuk Server Action basi, `?session_reset=1`, `safeRedirectPath`, `frontendApiProxy` + matcher `/__clerk/:path*`
- `lib/session.ts` — arahkan ke `/login?session_reset=1` bila `currentUser()` null
- `app/error.tsx`, `app/global-error.tsx` (baru) — error boundary berbahasa Indonesia
- `.env.example` — dokumentasi `NEXT_PUBLIC_CLERK_PROXY_URL`

**Checklist cek manual:**
- [ ] Buka `/`, `/kontak`, `/demo`, `/login` → pastikan tombol melayang "Tanya CS" muncul di kanan bawah dan mengarah ke `https://wa.me/6285117257123` dengan pesan pembuka
- [ ] Buka `/e/<slug>` dan `/e/<slug>/live` → pastikan tombol melayang TIDAK muncul
- [ ] Masuk ke `/events` → pastikan tombol "Bingung? Tanya CS di WA" tampil di header dashboard dan mengarah ke WhatsApp CS
- [ ] Uji login di browser normal & in-app browser (atau ubah User-Agent ke WhatsApp/Instagram di DevTools) → banner peringatan "Sebaiknya buka di Chrome atau Safari" muncul
- [ ] Uji `?session_reset=1` di `/login?session_reset=1` saat sudah login → sesi dibersihkan dan kembali ke form masuk tanpa loop
- [ ] (Opsional produksi) Jika user di jaringan tertentu gagal memuat login Clerk, aktifkan `NEXT_PUBLIC_CLERK_PROXY_URL=https://galeritamu.online/__clerk` di Vercel dan daftarkan di Clerk Dashboard > Domains > Frontend API

**TODO / belum selesai:**
- Tidak ada

---

## 2026-12-15 — Ganti payment gateway: Midtrans Snap → Duitku POP (sama seperti di dikasirin)

**Ringkasan:** Atas permintaan user ("inisiasi menggunakan duitku payment gateway.. sama seperti di dikasirin ya"), integrasi pembayaran dipindah dari Midtrans Snap ke **Duitku POP API (`createInvoice`)** mengikuti pola di `dikasirin-dashboard` (`src/lib/payment-gateway.ts` + redirect langsung ke `paymentUrl`).

Detail implementasi:
- **Env:** `DUITKU_MERCHANT_CODE`, `DUITKU_MERCHANT_KEY`, `DUITKU_IS_PRODUCTION` (`"true"` → `https://api-prod.duitku.com`, `"false"` → `https://api-sandbox.duitku.com`), dan opsional `DUITKU_CALLBACK_URL` (override untuk tunnel lokal; default `<appBaseUrl>/api/webhooks/duitku`). Sandbox diizinkan di Vercel Production atas permintaan user (banner "Mode uji (sandbox)" tetap ditampilkan).
- **Buat invoice (`lib/payments.ts` + `app/(dashboard)/events/payment-actions.ts`):** `POST /api/merchant/createInvoice` dengan header `x-duitku-signature` (`SHA256(merchantCode + timestamp + merchantKey)`), `x-duitku-timestamp`, `x-duitku-merchantcode`, `expiryPeriod: 60` menit. Order pending yang belum punya callback dipakai ulang dalam 50 menit.
- **Alur klien (`components/plan-picker.tsx`):** Tidak lagi memuat `snap.js`; tombol bayar langsung mengarahkan browser ke `paymentUrl` Duitku (`window.location.href`). Setelah selesai, Duitku mengembalikan organizer ke `/events/[id]/plan?order=<id>` dan `PaymentWatcher` mem-poll status DB sampai webhook masuk.
- **Webhook (`app/api/webhooks/duitku/route.ts`):** Menerima `application/x-www-form-urlencoded` maupun JSON, validasi Zod (`duitkuCallbackSchema`), verifikasi signature MD5 (`merchantCode + amount + merchantOrderId + merchantKey`, timing-safe) + cocokkan `merchantCode` dan `amount`. `resultCode === "00"` menaikkan paket secara atomik & idempoten (`db.batch`); `resultCode === "01"` menandai order pending sebagai `failed`.
- **Riwayat pembayaran (`/payments`):** Menampilkan label metode dari `paymentCode` Duitku (QRIS, OVO, DANA, ShopeePay, BCA/Mandiri/BNI/BRI/Permata VA, dll.) sekaligus tetap kompatibel dengan data riwayat Midtrans lama (tanpa migrasi DB). Tanpa dependency baru.

**File diubah:**
- `lib/duitku.ts` (baru) — konfigurasi sandbox/produksi, signature SHA-256 request & MD5 callback, schema callback, pemetaan `resultCode`
- `lib/duitku.test.ts` (baru) — unit test konfigurasi, signature, schema, dan pemetaan status Duitku
- `lib/payments.ts` — ganti `createSnapTransaction`/`applyMidtransNotification` menjadi `createDuitkuInvoice`/`applyDuitkuCallback`, `provider: "duitku"`, dukungan `paymentCode`
- `lib/billing.ts` — `PAYMENT_EXPIRY_MINUTES`, `StartPaymentResult` mengembalikan `paymentUrl`
- `db/schema.ts` — tambah `duitku?: { reference; paymentUrl }` di `PaymentRawPayload` (tanpa migrasi SQL)
- `app/api/webhooks/duitku/route.ts` (baru) — endpoint callback Duitku (form-urlencoded & JSON)
- `app/(dashboard)/events/payment-actions.ts` — `startPayment` membuat invoice Duitku & mengembalikan `paymentUrl`
- `app/(dashboard)/events/[id]/plan/page.tsx` — cek `getDuitkuConfig`, baca `?order` / `?merchantOrderId`, banner sandbox Duitku
- `components/plan-picker.tsx` — hapus `snap.js`, redirect langsung ke `paymentUrl`
- `components/payment-watcher.tsx`, `app/(dashboard)/payments/page.tsx` — tipe dari `lib/duitku` + label `paymentCode` Duitku
- Dihapus: `lib/midtrans.ts`, `app/api/webhooks/midtrans/route.ts`
- `.env.example`, `.env.local`, `CLAUDE.md` — perbarui env & dokumentasi ke Duitku POP

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` lolos (dicek AI)
- [ ] Isi `DUITKU_MERCHANT_CODE`, `DUITKU_MERCHANT_KEY`, `DUITKU_IS_PRODUCTION="false"` di `.env.local` (dari dashboard sandbox Duitku)
- [ ] Jalankan tunnel lokal (mis. `ngrok http 3000`) dan isi `DUITKU_CALLBACK_URL="https://<tunnel>/api/webhooks/duitku"`, lalu `pnpm dev`
- [ ] Buka `/events/<id>/plan` → banner "Mode uji (sandbox)" muncul → klik "Bayar Rp 49.000" → browser langsung diarahkan ke halaman checkout Duitku
- [ ] Selesaikan pembayaran di sandbox Duitku → kembali ke `/events/<id>/plan?order=<id>` → `PaymentWatcher` berubah ke "Pembayaran diterima. Paket Basic sudah aktif" setelah callback diterima
- [ ] Cek `/payments` → transaksi tampil dengan status "Lunas" dan metode pembayaran yang sesuai
- [ ] Uji keamanan: kirim callback dengan `signature` palsu ke `POST /api/webhooks/duitku` → `403`, paket tidak berubah; buka `/events/<id>/plan?order=<id>&resultCode=00` tanpa webhook → paket tetap tidak naik
- [ ] Vercel Production: isi `DUITKU_MERCHANT_CODE`, `DUITKU_MERCHANT_KEY`, `DUITKU_IS_PRODUCTION="true"` (kosongkan `DUITKU_CALLBACK_URL` agar otomatis memakai domain produksi)

**TODO / belum selesai:**
- Tidak ada migrasi DB baru; kolom `payments.provider` tetap menyimpan `"duitku"` untuk transaksi baru (data demo Midtrans lama tetap tampil di riwayat)
- Kredensial sandbox/produksi Duitku masih perlu diisi oleh user di `.env.local` dan Vercel

---

## 2026-12-14 — Proxy media R2 sementara (`/api/r2/[...key]`) + seed data demo Premium (di luar sprint)

**Ringkasan:** Membuat 1 acara demo lengkap paket **Premium** untuk akun `ffelixhermawan@gmail.com` (**Resepsi Pernikahan Nadia & Raka**, slug `nadia-raka-2026`) berisi 100 foto pernikahan/resepsi asli (84 `approved`, 11 `pending`, 5 `hidden`), 1 banner custom, dan 1 pembayaran Midtrans QRIS Rp 99.000 (`paid`), dengan 301 objek WebP (`cover`, `original`, `display`, `thumb`) diunggah ke bucket R2 `galeri-tamu`.

Saat pengujian lokal ditemukan bahwa domain `*.r2.dev` diblokir oleh ISP Indonesia (redirect ke `internet-positif.info`), sedangkan endpoint S3 R2 (`*.r2.cloudflarestorage.com`) tidak diblokir. Atas pilihan user, ditambahkan route proxy sementara `GET /api/r2/[...key]` agar gambar tampil langsung di jaringan Indonesia tanpa VPN/custom domain selama demo/development:
- Validasi ketat `isPublicMediaKey` di `lib/upload-rules.ts` (hanya `events/{ULID}/{original|display|thumb|cover}/{ULID}.{webp|jpg}`).
- Helper `getObjectStream` di `lib/r2.ts` membaca objek R2 sebagai `ReadableStream` (mengembalikan `null` saat `NoSuchKey`/`NotFound`).
- `GET /api/r2/[...key]` mengembalikan stream gambar dengan header `Cache-Control: public, max-age=31536000, immutable`, `ETag` + dukungan `304 Not Modified`, dan `X-Content-Type-Options: nosniff`.
- `.env.local`: `R2_PUBLIC_URL="/api/r2"` (saat produksi, cukup ganti kembali ke Custom Domain R2 tanpa ubah kode).

**File diubah:**
- `lib/upload-rules.ts` — tambah validator `isPublicMediaKey`
- `lib/r2.ts` — tambah helper `getObjectStream`
- `app/api/r2/[...key]/route.ts` (baru) — proxy streaming sementara untuk objek media R2
- `lib/gallery.test.ts` — tambah 2 unit test untuk `isPublicMediaKey` (total 36 test)
- `.env.local` — set `R2_PUBLIC_URL="/api/r2"`

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (36 test), `pnpm build` lolos (dicek AI)
- [x] Smoke test `next start`: `/api/r2/events/.../cover/...webp` dan `.../thumb/...webp` → `200 OK` (`image/webp`, cache immutable); path tidak valid → `404` (dicek AI)
- [ ] Restart `pnpm dev`, buka `/events/01M9HZ9290SBF5SYF1D35C4CPA`, `/events/01M9HZ9290SBF5SYF1D35C4CPA/photos`, `/e/nadia-raka-2026`, `/e/nadia-raka-2026/album`, dan `/e/nadia-raka-2026/live` → pastikan banner dan seluruh foto tampil mulus

**TODO / belum selesai:**
- Untuk produksi, pasang Custom Domain di Cloudflare R2 (mis. `https://foto.domainanda.id`) dan ganti `R2_PUBLIC_URL` ke domain tersebut agar traffic gambar kembali dilayani langsung oleh CDN Cloudflare, bukan fungsi serverless Vercel

---

## 2026-12-14 — Banner foto acara (cover custom untuk semua paket, di luar sprint)

**Ringkasan:** Atas permintaan user ("user bisa nambahi foto acara ya buat banner tiap acara jadi ada bannernya") dan konfirmasi bahwa fitur ini aktif untuk semua paket (Gratis, Basic, Premium), organizer kini bisa menambah, mengganti, dan menghapus foto banner untuk setiap acara. Kolom `events.cover_key` sudah tersedia sejak Sprint 1 sehingga **tidak perlu migrasi DB**.

Alur upload tetap mematuhi aturan proyek (file tidak pernah melewati server Next.js):
- Browser mengompres foto banner lewat `browser-image-compression` (maks 1920px, target ~0,8 MB, WebP/JPEG, EXIF/GPS dibuang).
- Server Action `presignCoverUpload` (validasi Zod + `requireUser` + cek kepemilikan `getOwnedEvent`) membuat presigned PUT URL ke key `events/{eventId}/cover/{coverId}.{webp|jpg}` (header `Content-Type` saja, cocok dengan CORS R2 yang sudah ada).
- Klien melakukan PUT langsung ke R2 dengan progres, lalu memanggil `saveEventCover` yang memverifikasi objek lewat `headObjectSize` (maks 4 MB), memperbarui `events.cover_key`, menghapus objek banner lama di R2 (idempoten), dan me-revalidate jalur dashboard + halaman tamu.
- Bisa dipasang saat **buat event baru** (`/events/new`), **ubah event** (`/events/[id]/edit`) dengan drag-and-drop + pratinjau langsung di kartu pratinjau, maupun langsung dari hero **detail event** (`/events/[id]`) lewat tombol "Tambah banner" / "Ganti banner" / hapus.
- Di mode buat event, foto dikompres dan divalidasi sebelum baris event disimpan; jika upload ke R2 gagal setelah event dibuat, `createdEventId` diingat agar tombol coba lagi tidak membuat event duplikat.
- Banner tampil di kartu daftar event (`/events`), hero detail event (`/events/[id]`), halaman upload tamu (`/e/[slug]`), album publik (`/e/[slug]/album`), serta latar lembut saat slideshow belum memiliki foto (`/e/[slug]/live`). `PLANS.free.customCover` dan `PLANS.basic.customCover` di `lib/plans.ts` diubah menjadi `true`. Tanpa dependency baru.

**File diubah:**
- `lib/upload-rules.ts` — konstanta kompresi/batas banner (`COVER_MAX_DIMENSION`, `COVER_TARGET_MB`, `MAX_COVER_BYTES`) dan `isCoverObjectKey`
- `lib/r2.ts` — helper `coverKey` dan `isR2Configured`
- `lib/validation.ts` — schema Zod `presignCoverInputSchema`, `saveCoverInputSchema`, `removeCoverInputSchema`
- `lib/plans.ts` — aktifkan `customCover: true` untuk semua paket (Gratis, Basic, Premium)
- `lib/cover-upload.ts` (baru) — kompresi browser, PUT langsung ke R2 dengan progres, dan orkestrasi upload banner
- `lib/gallery.test.ts` — tambah unit test untuk `isCoverObjectKey` (total 34 test)
- `app/(dashboard)/events/cover-actions.ts` (baru) — Server Actions `presignCoverUpload`, `saveEventCover`, `removeEventCover`
- `app/(dashboard)/events/actions.ts` — dukung `deferRedirect` agar form bisa upload/hapus banner sebelum redirect + `revalidatePath`
- `components/dashboard/brand.tsx` — komponen bersama `EventCoverBackdrop`
- `components/event-hero-cover.tsx` (baru) — hero detail event dengan tombol cepat tambah/ganti/hapus banner + pratinjau langsung
- `components/event-form.tsx` — input upload banner (klik & drag-and-drop, ganti/hapus, pratinjau langsung)
- `app/(dashboard)/events/page.tsx` — tampilkan foto banner pada kartu event
- `app/(dashboard)/events/[id]/page.tsx` — pakai `EventHeroCover` dengan `coverUrl` dari R2
- `app/(dashboard)/events/[id]/edit/page.tsx` — kirim `initialCoverUrl` ke `EventForm`
- `components/public/guest-shell.tsx` — tinggi banner mode compact (halaman album) disesuaikan saat foto banner terpasang
- `app/e/[slug]/live/page.tsx`, `components/live-slideshow.tsx` — tampilkan banner lembut di latar saat slideshow belum ada foto

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (34 test), `pnpm build` lolos (dicek AI)
- [ ] Pastikan env R2 (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`) terisi di `.env.local` dan CORS sudah dijalankan (`pnpm r2:cors`)
- [ ] Buka `/events/new`, isi nama & tanggal, pilih foto banner (atau seret gambar ke kotak upload) → pratinjau di kanan langsung berubah memakai foto banner → klik "Buat event" → mendarat di `/events/<id>` dengan banner tampil di hero
- [ ] Cek `/events` → kartu event menampilkan foto banner yang sama dengan kotak tanggal tidak terpotong
- [ ] Di `/events/<id>`, klik "Ganti banner" → pilih foto baru → banner berganti langsung dengan progres, objek banner lama terhapus di R2
- [ ] Klik ikon tempat sampah di hero `/events/<id>` → konfirmasi "Hapus" → banner kembali ke gradasi bawaan dan `cover_key` jadi `null`
- [ ] Buka `/events/<id>/edit` → tambah/ganti/hapus banner → klik "Simpan perubahan" → perubahan tersimpan
- [ ] Buka `/e/<slug>` dan `/e/<slug>/album` di HP/browser → banner acara tampil penuh di bagian atas hero
- [ ] Buka `/e/<slug>/live` pada event tanpa foto → foto banner tampil lembut sebagai latar di belakang judul acara
- [ ] Uji file non-gambar (mis. `.txt` diganti `.jpg`) → ditolak dengan pesan error sebelum membuat event

**TODO / belum selesai:**
- Tidak ada migrasi DB baru; pastikan bucket R2 memiliki akses publik (`R2_PUBLIC_URL`) agar banner muncul di dashboard dan halaman tamu
- Belum ada fitur crop/posisi fokus manual (banner memakai `object-cover` tengah); tambahkan jika dibutuhkan nanti

---

## 2026-12-14 — Perbaikan alur login + redesain dashboard organizer (di luar sprint)

**Ringkasan:** Permintaan user: "dashboard nya itu designnya sederhana banget.. form dan dashboard
eventnya di percantik ya.. terus setelah login malah ke halaman utama lagi dan klik masuk ga bisa".

Bug login (penyebab): setelah sesi 2026-12-12 ada setup Clerk kedua (kemungkinan dari quickstart Clerk):
`ClerkProvider` di root layout, halaman `/sign-in` + `/sign-up`, dan `.env.local` dengan
`NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/`. Akibatnya setelah login diarahkan ke `/`, dan tombol
"Masuk" (`/login`) saat sudah login langsung dilempar `<SignIn>` kembali ke `/`. Perbaikan:
- Root `ClerkProvider` dihapus (landing/halaman tamu kembali tanpa script Clerk), `app/sign-in` dan
  `app/sign-up` dihapus; satu-satunya halaman masuk tetap `/login`.
- `.env.local`: URL masuk/daftar → `/login`, fallback redirect → `/events`.
- `proxy.ts`: `clerkMiddleware` diberi `signInUrl`/`signUpUrl: "/login"` (tidak bergantung env);
  user yang sudah login dan membuka `/login` langsung diarahkan ke `redirect_url` (hanya path di situs
  sendiri, cegah open redirect) atau `/events`.
- `.env.example` berisi key Clerk asli (`pk_test_`/`sk_test_`) → dikosongkan. **Rotasi secret key Clerk**
  kalau file itu sempat dibagikan/di-commit.

Redesain: dashboard dan `/login` memakai identitas landing (paper/ink/coral/marigold/lagoon, Fraunces +
Plus Jakarta Sans) lewat kelas `.brand` di `globals.css` yang menimpa token shadcn, jadi halaman foto,
paket, dan pembayaran ikut bergaya merek tanpa diubah. Header baru (logo, nav ikon, avatar inisial,
tombol keluar). Daftar event: statistik ringkas, kartu dengan sampul gradasi per event + kotak tanggal,
bar kuota, status upload, kartu "Buat event baru", empty state 3 langkah, skeleton loading. Form event:
kartu dengan ikon per field, input lebih tinggi, peringatan saat slug diubah di mode edit, pratinjau
langsung (sampul, nama, tanggal, link) + "Setelah event dibuat". Detail event: hero dengan sampul,
status pill, tombol aksi (Kelola foto, Slideshow, Ubah), 4 kotak statistik (klik → tab foto), banner
foto menunggu moderasi, tata letak 2 kolom (Slideshow + Pengaturan | QR & link tamu, Album, Paket).
Lebar konten dashboard 4xl → 6xl. Tanpa dependency baru (ikon dari `lucide-react` yang sudah ada).

**File diubah:**
- `app/layout.tsx` — hapus `ClerkProvider` root
- `app/sign-in/`, `app/sign-up/` — dihapus
- `proxy.ts` — redirect `/login` → dashboard bila sudah masuk, `signInUrl` eksplisit
- `components/auth-provider.tsx` — `appearance` Clerk (warna ink, radius)
- `.env.local` (URL Clerk), `.env.example` (key dikosongkan)
- `app/fonts.ts` (baru) — font merek bersama; `app/(marketing)/layout.tsx` memakainya
- `app/globals.css` — tema `.brand`
- `components/dashboard/brand.tsx` (baru) — `BrandLogo`, `coverClass`, `CoverDots`, `DateTile`
- `components/dashboard/link-field.tsx` (baru) — baris link + salin + buka
- `app/(dashboard)/layout.tsx`, `app/(dashboard)/events/page.tsx`, `app/(dashboard)/events/new/page.tsx`,
  `app/(dashboard)/events/[id]/page.tsx`, `app/(dashboard)/events/[id]/edit/page.tsx`
- `components/event-form.tsx` — tampilan baru + pratinjau (field form & action tidak berubah)
- `components/event-qr.tsx` — QR vertikal berbingkai
- `app/login/layout.tsx`, `app/login/[[...rest]]/page.tsx` — halaman masuk bergaya merek

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (32), `pnpm build` lolos (dicek AI)
- [x] Build produksi di port terpisah: `/events` tanpa login → 307 ke `/login?redirect_url=...`; `/` dan `/e/<slug>` tidak memuat `clerk.browser.js`; form `/login` tampil (dicek AI)
- [ ] Hentikan `npm start` lama, lalu `pnpm build && pnpm start` (atau `pnpm dev`) agar env + kode baru terbaca
- [ ] Login di `/login` → mendarat di `/events` (bukan `/`)
- [ ] Sudah login, buka `/` lalu klik "Masuk" → langsung ke `/events`
- [ ] `/login?redirect_url=https://contoh.com` saat sudah login → ke `/events`, bukan situs luar
- [ ] Dashboard Clerk > Settings: isi nama aplikasi "Galeri Tamu" (judul form sekarang "Continue to" kosong)
- [ ] `/events` tanpa event → empty state 3 langkah; dengan event → kartu bersampul warna, statistik di atas
- [ ] `/events/new`: ketik nama → slug + pratinjau ikut berubah; pilih tanggal → kotak tanggal muncul; error validasi tetap tampil
- [ ] `/events/<id>/edit`: ubah slug → hint berubah jadi peringatan kuning
- [ ] `/events/<id>`: hero, statistik (klik "Menunggu" → tab pending), banner moderasi saat ada foto pending, QR bisa diunduh, Salin/Buka link jalan, Pengaturan tetap tersimpan
- [ ] Semua halaman di atas dicek di lebar HP (±375px): tanpa scroll horizontal
- [ ] Halaman foto, paket, pembayaran tetap rapi dengan tema baru

**TODO / belum selesai:**
- Rotasi `CLERK_SECRET_KEY` jika `.env.example` lama pernah tersebar.
- Halaman foto/paket/pembayaran hanya ikut tema warna; judul dan tata letaknya belum diredesain.
- Nav header belum punya state aktif (butuh komponen klien `usePathname`).

---

## 2026-12-12 — Ganti auth: Auth.js → Clerk (di luar sprint)

**Ringkasan:** Atas permintaan user ("authnya ubah ya pakai clerk aja"), login organizer pindah dari
Auth.js (Google + magic link Resend, sesi database) ke Clerk (`@clerk/nextjs` 7.15). Halaman `/login`
sekarang komponen `<SignIn withSignUp>` Clerk (masuk + daftar dalam satu alur, bahasa Indonesia lewat
`@clerk/localizations` `idID`); metode masuk (Google, kode/link email, dll.) diatur di dashboard Clerk,
bukan di kode. Tombol "Keluar" memakai `<SignOutButton>`.

Keputusan yang perlu diketahui:
- **Tabel `users` tetap ada** karena `events.owner_id` dan `payments.user_id` FK ke sana; `users.id`
  sekarang = user ID Clerk (`user_...`). `requireUser()` membuat baris lokal saat organizer pertama
  kali membuka dashboard (profil diambil sekali dari Clerk Backend API, upsert), request berikutnya
  hanya satu SELECT. Tanpa webhook Clerk: perubahan nama/email di Clerk tidak tersinkron (lihat TODO).
- Tabel `accounts`, `sessions`, `verificationTokens`, kolom `users.emailVerified`, dan unique email
  dihapus → migrasi `0003_clerk_auth.sql`. Email tidak unik lagi (akun Clerk yang dihapus lalu dibuat
  ulang dengan email sama mendapat ID baru).
- **Data lama**: user/event yang dibuat lewat Auth.js punya `owner_id` ID lama, jadi tidak terlihat
  setelah masuk lewat Clerk. Migrasi Sprint 1–5 belum pernah dijalankan ke Neon (lihat TODO lama),
  jadi seharusnya tidak ada data yang hilang.
- `ClerkProvider` hanya di layout dashboard dan `/login` (`components/auth-provider.tsx`), bukan root
  layout → halaman tamu `/e/*` dan landing tidak memuat script Clerk (tetap ringan di HP murah).
- `proxy.ts`: `/e/*` tidak menyentuh Clerk (hanya cookie `guest_token`); `/events/*`, `/payments/*`
  dilindungi `auth.protect()` (redirect ke `/login?redirect_url=...`), `/login/*` lewat `clerkMiddleware`.
- `<SignIn>` dibungkus `<Suspense>` (membaca pathname; wajib dengan `cacheComponents`).
- Dependency: `+@clerk/nextjs` (auth), `+@clerk/localizations` (teks UI Clerk berbahasa Indonesia);
  `-next-auth`, `-@auth/drizzle-adapter`.
- Env: `AUTH_SECRET`, `AUTH_GOOGLE_*`, `AUTH_RESEND_KEY`, `AUTH_EMAIL_FROM` tidak dipakai lagi →
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`. Kosong di development = Clerk keyless.

**File diubah:**
- `lib/session.ts` — `requireUser` pakai `auth()` Clerk + buat baris `users` lokal
- `proxy.ts` — `clerkMiddleware` untuk dashboard/login, `/e/*` tetap guest token saja
- `components/auth-provider.tsx` (baru) — `ClerkProvider` + lokalisasi + URL redirect
- `app/login/layout.tsx` (baru), `app/login/[[...rest]]/page.tsx` (baru) — halaman masuk Clerk
- `app/(dashboard)/layout.tsx` — dibungkus `AuthProvider`, tombol keluar `SignOutButton`
- `db/schema.ts`, `db/migrations/0003_clerk_auth.sql` (+ meta) — hapus tabel Auth.js
- Dihapus: `lib/auth.ts`, `app/api/auth/[...nextauth]/route.ts`, `app/login/{page.tsx,actions.ts,email-login-form.tsx}`, `app/login/cek-email/page.tsx`
- `package.json`, `pnpm-lock.yaml`, `.env.example`, `CLAUDE.md`

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (32), `pnpm build` lolos (dicek AI, tanpa env)
- [ ] Buat aplikasi Clerk (`vercel integration add clerk` atau dashboard.clerk.com), aktifkan Google + Email di User & Authentication, isi `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` di `.env.local`
- [ ] `pnpm db:migrate` → tabel `accounts`, `sessions`, `verificationTokens` hilang; `users` tinggal kolom `id, name, email, image`
- [ ] `pnpm dev`, buka `/events` tanpa login → diarahkan ke `/login?redirect_url=...`; form Clerk berbahasa Indonesia + teks "Untuk penyelenggara acara…"
- [ ] Daftar dengan email baru (kode verifikasi) → masuk ke `/events`; header menampilkan nama/email; Drizzle Studio: baris `users` dengan id `user_...`
- [ ] Keluar → kembali ke `/`; masuk lagi via Google → ke `/events`
- [ ] Buka `/events/<id>/plan` saat belum login → setelah login kembali ke halaman itu
- [ ] Buat event → `events.owner_id` = id Clerk; login akun lain → `/events/<id>` milik akun pertama → 404
- [ ] DevTools Network di `/e/<slug>` dan `/`: tidak ada request ke `clerk.*` / `*.clerk.accounts.dev`; cookie `guest_token` tetap di-set
- [ ] Vercel: isi env Clerk per environment (Production pakai key `pk_live_`/`sk_live_` + domain produksi di dashboard Clerk); hapus env `AUTH_*` lama

**TODO / belum selesai:**
- Belum ada webhook Clerk (`user.updated`/`user.deleted`) untuk sinkron nama/email atau menangani akun yang dihapus; tambahkan jika dibutuhkan (verifikasi signature Svix)
- `docs/brief.md` masih menyebut Auth.js di tabel stack/skema (dokumen milik user, tidak diubah)
- Tampilan komponen Clerk belum disesuaikan dengan tema (pakai `appearance` jika perlu)

---

## 2026-12-10 — Landing page: desain ulang + demo interaktif (di luar sprint)

**Ringkasan:** Halaman utama `/` ditulis ulang atas permintaan user ("buat menarik, kasih demo, hook
menarik, desain beda tapi ramah semua kalangan, animasi halus, interaktif"). Gaya "scrapbook
polaroid": kertas krem, tinta gelap, aksen marigold/coral/hijau laut; font Fraunces (judul),
Plus Jakarta Sans (isi), Caveat (caption tulisan tangan) lewat `next/font` — **tanpa dependency baru**.
Foto contoh berupa ilustrasi gradien + ikon (tanpa file gambar). Token warna & animasi hanya dipakai
landing (utility baru `bg-paper`, `text-ink`, `animate-*`); tema dashboard tidak berubah.

Bagian halaman: hero dengan kata berganti ("Kenang *nikahan/wisuda/…* dari ratusan sudut") + **demo
HP → layar acara** (pilih foto, tekan kirim, foto "terbang" ke slideshow, foto baru diprioritaskan,
ganti jenis acara; berjalan otomatis bila belum disentuh dan hanya saat terlihat) → strip polaroid
berjalan → hook masalah (mock chat grup keluarga yang foto-fotonya hilang) → cara kerja 3 langkah
(animasi QR scan, progres upload, slideshow) → **playground 3 tab**: saring foto (setujui/sembunyikan),
sinyal lemah (ubah sinyal kuat/lemah/putus, antre + ulang otomatis), unduh album (simulasi ZIP) →
persona (tamu/tuan rumah/operator) → harga (dari `lib/plans.ts`, termasuk "± Rp 98 per foto" yang
dihitung otomatis) → FAQ (`<details>`, tanpa JS) → CTA akhir. Semua animasi menghormati
`prefers-reduced-motion`; konten reveal tetap tampil tanpa JS (`<noscript>`).

**File diubah:**
- `app/(marketing)/page.tsx` — tulis ulang landing (Server Component + pulau klien)
- `app/(marketing)/layout.tsx` (baru) — font landing + wrapper `.landing`
- `app/globals.css` — token warna landing, keyframes, `.reveal`, reduced-motion
- `components/landing/scenes.tsx` (baru) — `FauxPhoto`, `Polaroid`, daftar scene ilustrasi
- `components/landing/hero-demo.tsx` (baru) — demo HP → layar
- `components/landing/playground.tsx` (baru) — demo moderasi / sinyal lemah / unduh ZIP
- `components/landing/step-visuals.tsx` (baru) — ilustrasi CSS cara kerja
- `components/landing/reveal.tsx`, `components/landing/rotating-word.tsx` (baru) — animasi scroll & kata berganti

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (32), `pnpm build` lolos (dicek AI); `/` tetap statis (○)
- [x] Dicek AI di Chrome (1366px & 390px): tidak ada scroll horizontal, demo hero/playground berjalan
- [ ] `pnpm dev` → buka `/` di HP: kata di judul berganti tiap ±2,4 dtk; strip polaroid bergerak
- [ ] Hero: klik chip "🎓 Wisuda" → judul & foto di HP/layar berganti; tekan "Kirim foto sebagai …" → HP berkedip, foto terbang ke layar, muncul "✨ Foto baru masuk!", jumlah foto +1
- [ ] Diamkan hero ±4 dtk tanpa klik → demo mengirim foto sendiri; gulir menjauh → berhenti
- [ ] Bagian "Coba sendiri": tab Saring foto (Tampilkan/Sembunyikan sampai habis → "Ulangi demo"), Sinyal lemah (pilih "Putus" → "Menunggu sinyal…", "Kuat" → cepat selesai), Unduh album (tombol → progres → `album-rara-dimas.zip`)
- [ ] FAQ bisa dibuka-tutup; link nav "Cara kerja/Coba demo/Harga/Tanya jawab" menggulir ke bagian yang benar (tidak tertutup header)
- [ ] macOS: Pengaturan Aksesibilitas → Kurangi gerakan → muat ulang `/`: tidak ada animasi berjalan, semua konten tampil
- [ ] Harga di kartu sama dengan `lib/plans.ts` (ubah angka di sana → landing ikut berubah)

**TODO / belum selesai:**
- Foto contoh masih ilustrasi; ganti dengan foto acara asli (dengan izin) bila sudah ada, lewat `next/image`
- Nama produk masih "Galeri Tamu" (nama kerja); belum ada OG image / metadata khusus landing
- Belum ada testimoni/logo klien (sengaja tidak dibuat agar tidak memalsukan bukti sosial)

---

## 2026-12-10 — Sprint 5: Paket, kuota, pembayaran Midtrans

**Ringkasan:** Halaman pilih paket `/events/[id]/plan` (kartu Gratis/Basic/Premium dari `lib/plans.ts`,
bar kuota, tombol "Bayar Rp …"). Tombol memanggil Server Action `startPayment` (Zod → `requireUser` →
`getOwnedEvent` → harga dari `lib/plans.ts`) yang menyimpan `payments` status `pending` lalu membuat
transaksi Snap (REST `fetch`, tanpa SDK) dan mengembalikan token; klien memuat `snap.js` saat tombol
ditekan dan membuka popup (QRIS, GoPay, ShopeePay, VA BCA/BNI/BRI/Permata/Mandiri/lainnya). Callback
Snap hanya pindah ke `?order=<id>` yang mem-poll status DB tiap 3 dtk (maks ±2 mnt) — **tidak pernah
menaikkan paket**. `POST /api/webhooks/midtrans`: Zod → verifikasi `signature_key`
(SHA-512, waktu konstan) → cari order via `provider_ref` → cek `gross_amount` = `amount` → lunas:
`db.batch` (satu transaksi) update `payments` (`status <> 'paid'`) + naikkan event (`plan`,
`photo_limit`, `storage_expires_at`). Riwayat pembayaran `/payments` (link "Pembayaran" di header).
Kuota: bar sisa kuota + peringatan ≥80%/penuh di detail event dan halaman paket, jumlah foto +
badge "Hampir penuh"/"Kuota penuh" di daftar event, pesan ramah tamu di `/e/[slug]` dan respons presign.

Keputusan yang perlu diketahui:
- **Test developer tidak ada**: `lib/__tests__` (kuota + webhook) yang disebut di prompt tidak ditemukan
  di repo. Atas pilihan user, implementasi memakai API rancangan AI dan **tidak** menambah test kuota/
  pembayaran. API yang perlu dicocokkan saat test masuk: `lib/quota.ts` (`checkUploadAllowed`,
  `remainingPhotos`, `summarizeQuota`, `GUEST_MESSAGES`) dan `lib/midtrans.ts` (`computeSignature`,
  `verifySignature`, `mapTransactionStatus`, `grossAmountMatches`, `getMidtransConfig`,
  `midtransNotificationSchema`). Logika signature/status/config sudah dicek AI dengan skrip sekali pakai
  di luar repo (lolos), bukan test permanen.
- **order_id Midtrans = `payments.id` = `provider_ref`** (ULID). Order dibuat di DB sebelum memanggil
  Snap, jadi webhook selalu menemukan barisnya; jika Snap API gagal, baris ditandai `failed`.
- **Idempoten + aman urutan**: update `payments` hanya jika belum `paid`; update event hanya jika
  `events.plan < plan_baru` (urutan enum `plan_t` free < basic < premium) — notifikasi dobel tidak
  mengubah apa pun, dan order Basic yang lunas setelah Premium tidak menurunkan paket. `photo_limit`
  dan `storage_expires_at` memakai `greatest(...)` (tidak pernah berkurang). Notifikasi
  pending/expire/deny/cancel/failure hanya mengubah order yang masih `pending`; refund/chargeback
  diabaikan (dicatat di log).
- **Harga naik paket = selisih** (Basic → Premium bayar Rp 50.000), lewat `upgradePriceIdr` di
  `lib/plans.ts`. Ubah di sana jika ingin tetap harga penuh.
- **Pakai ulang order**: menekan "Bayar" lagi dalam 50 menit untuk paket yang sama memakai token Snap
  yang sama (belum ada metode dipilih), jadi tidak menumpuk order pending. Token Snap disimpan di
  `raw_payload.snap`, notifikasi terakhir di `raw_payload.notification` (merge jsonb). Expiry Snap 60 mnt.
- **Riwayat**: order `pending` > 24 jam ditampilkan "Kedaluwarsa" (Midtrans tidak mengirim notifikasi
  untuk Snap yang ditutup tanpa memilih metode); status di DB tetap `pending`.
- **Sandbox vs produksi**: `getMidtransConfig` memilih URL Snap API/snap.js dari
  `MIDTRANS_IS_PRODUCTION`, menolak key `SB-` di mode produksi / key `Mid-` di mode sandbox, dan
  menolak sandbox saat `VERCEL_ENV=production` (simulator sandbox = upgrade gratis). Halaman paket
  menampilkan banner "Mode uji (sandbox)". Env kosong → tombol bayar disembunyikan.
  `MIDTRANS_NOTIFICATION_URL` (opsional) mengirim header `X-Override-Notification` untuk tunnel/preview.
- Respons webhook: signature salah 403, payload rusak 400, jumlah tidak cocok 400 (paket tidak naik),
  DB gagal 500 (Midtrans mengulang), order tidak dikenal 200 (tombol "test notification").
- Kuota dashboard memakai `countQuotaPhotos` (tanpa foto `failed`), sama dengan aturan presign;
  `countEventPhotos` di `lib/events.ts` (menghitung `failed`) dihapus karena tidak dipakai lagi.
- Index baru `idx_payments_user (user_id, created_at)` untuk riwayat → migrasi `0002_payments_user_index.sql`.
- Tidak ada dependency baru (Snap API via `fetch`, signature via `node:crypto`, snap.js dari CDN Midtrans).

**File diubah:**
- `lib/midtrans.ts` (baru) — config sandbox/produksi, signature, schema notifikasi, pemetaan status
- `lib/payments.ts` (baru) — order pending, pakai ulang token, Snap API, terapkan notifikasi (batch), riwayat
- `lib/billing.ts` (baru) — label status, expiry Snap, tipe hasil action (aman untuk klien)
- `lib/plans.ts` — `planRank`, `upgradePriceIdr`, `formatStorageDays`
- `lib/quota.ts` — `summarizeQuota`, `QUOTA_WARNING_RATIO`, `GUEST_MESSAGES`
- `lib/photos.ts` — `countQuotaPhotosByEvent`; `lib/events.ts` — hapus `countEventPhotos`
- `lib/validation.ts` — `startPaymentInputSchema`, `paymentIdSchema`
- `db/schema.ts` (+ `db/migrations/0002_payments_user_index.sql`, meta) — index payments, tipe `PaymentRawPayload`
- `app/(dashboard)/events/payment-actions.ts` (baru) — `startPayment`, `getPaymentStatus`
- `app/api/webhooks/midtrans/route.ts` (baru) — webhook
- `app/(dashboard)/events/[id]/plan/page.tsx` (baru), `components/plan-picker.tsx`, `components/payment-watcher.tsx`, `components/quota-meter.tsx` (baru)
- `app/(dashboard)/payments/page.tsx` (baru) — riwayat pembayaran
- `app/(dashboard)/events/[id]/page.tsx` — kartu Paket (kuota, naikkan paket, riwayat) dipindah ke atas
- `app/(dashboard)/events/page.tsx` — jumlah foto/kuota + badge per event
- `app/(dashboard)/layout.tsx` — link "Pembayaran"; `proxy.ts` — matcher `/payments`
- `app/e/[slug]/page.tsx`, `app/api/events/[slug]/uploads/route.ts` — pesan ramah kuota penuh/upload ditutup
- `.env.example` — panduan env Midtrans sandbox/produksi + `MIDTRANS_NOTIFICATION_URL`

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (32 test), `pnpm build` lolos (dicek AI, tanpa env)
- [ ] Uji asap tanpa DB (belum dijalankan AI; diblokir izin): `pnpm start` dengan `MIDTRANS_SERVER_KEY=SB-Mid-server-TEST MIDTRANS_CLIENT_KEY=SB-Mid-client-TEST` → `POST /api/webhooks/midtrans` body `x` → 400; signature salah → 403; tanpa env Midtrans → 503; `/payments` tanpa login → redirect `/login`
- [ ] `pnpm db:migrate` → index `idx_payments_user` ada di tabel `payments`
- [ ] Daftar akun sandbox di dashboard.sandbox.midtrans.com → Settings > Access Keys → isi `MIDTRANS_SERVER_KEY`/`MIDTRANS_CLIENT_KEY` (berawalan `SB-Mid-`) + `MIDTRANS_IS_PRODUCTION=false` di `.env.local`
- [ ] Jalankan tunnel (mis. `ngrok http 3000`), isi `MIDTRANS_NOTIFICATION_URL=https://<tunnel>/api/webhooks/midtrans`, `pnpm dev`
- [ ] Daftar event → kolom "x / 50 foto"; detail event → kartu Paket (kedua dari atas) dengan bar kuota + "Naikkan paket" + "Riwayat pembayaran"
- [ ] "Naikkan paket" → `/events/<id>/plan`: banner "Mode uji (sandbox)", 3 kartu paket (Gratis = "Paket saat ini"), tombol "Bayar Rp 49.000" dan "Bayar Rp 99.000"
- [ ] **Bayar QRIS sandbox**: Basic → popup Snap → pilih QRIS → salin URL gambar QR ke simulator.sandbox.midtrans.com (QRIS) → bayar → halaman jadi "Menunggu konfirmasi…" lalu "Pembayaran diterima. Paket Basic aktif" dalam ±10 dtk; badge paket jadi Basic, kuota 500, "Disimpan sampai" ±30 hari setelah acara
- [ ] Drizzle Studio: baris `payments` status `paid`, `paid_at` terisi, `provider_ref` = `id`, `raw_payload` berisi `snap` + `notification`; `events.plan = basic`, `photo_limit = 500`
- [ ] Naik Basic → Premium: tombol "Bayar Rp 50.000" + teks "cukup bayar selisih"; bayar GoPay/ShopeePay di simulator → Premium, kuota 3.000, simpan 1 tahun
- [ ] **Tidak naik dari redirect**: tekan Bayar, tutup popup tanpa membayar → pesan "Pembayaran belum selesai…"; buka manual `/events/<id>/plan?order=<id>&transaction_status=settlement` → tetap "Menunggu konfirmasi", paket tidak berubah
- [ ] Tekan "Bayar" dua kali (tutup popup di antaranya) → di Drizzle Studio hanya ada 1 order pending untuk paket itu
- [ ] VA sandbox (BCA/BNI): pilih VA, tutup popup → halaman menunggu; bayar VA di simulator beberapa menit kemudian → riwayat jadi "Lunas" dan paket naik tanpa membuka halaman
- [ ] **Idempoten**: dashboard Midtrans sandbox → Transactions → order lunas → kirim ulang notifikasi (Resend notification) → log `already_paid`, tidak ada perubahan di DB; webhook 200
- [ ] Biarkan order VA kedaluwarsa (atau Cancel di dashboard Midtrans) → riwayat "Kedaluwarsa"/"Gagal", paket tetap
- [ ] Kirim `curl -X POST https://<tunnel>/api/webhooks/midtrans -H 'content-type: application/json' -d '{"order_id":"<id order pending>","status_code":"200","gross_amount":"49000.00","signature_key":"palsu","transaction_status":"settlement"}'` → 403, paket tidak naik
- [ ] `/payments` → daftar order (event, paket, waktu WIB, metode mis. "QRIS", jumlah, status); login akun lain → tidak melihat order akun pertama; `/events/<id>/plan?order=<order akun lain>` → tidak ada status pembayaran
- [ ] **Kuota penuh**: set `photo_limit` = jumlah foto (Drizzle Studio) → detail event: bar merah "Kuota penuh" + teks naikkan paket; daftar event badge "Kuota penuh"; `/e/<slug>` di HP: "Album foto acara ini sudah penuh… Terima kasih sudah ikut berbagi momen!"; tamu yang sedang upload melihat pesan yang sama
- [ ] Kuota 80%: set `photo_limit` sedikit di atas jumlah foto → bar kuning "Kuota hampir habis"
- [ ] Setelah kuota penuh, bayar Basic → tamu langsung bisa upload lagi (muat ulang `/e/<slug>`); watermark slideshow hilang dalam ±6 dtk
- [ ] Hapus env Midtrans → halaman paket menampilkan "Pembayaran belum diaktifkan…", tanpa tombol bayar
- [ ] Vercel: env Production pakai key produksi (`Mid-…`) + `MIDTRANS_IS_PRODUCTION=true`; Preview/Development pakai sandbox. Notification URL di dashboard Midtrans produksi = `https://<domain>/api/webhooks/midtrans`. Uji: deploy produksi dengan key sandbox → halaman paket "Pembayaran belum diaktifkan" + log `konfigurasi salah`

**TODO / belum selesai:**
- Test developer untuk `lib/quota.ts` dan verifikasi webhook belum ada di repo (`lib/__tests__` tidak ditemukan); saat ditambahkan, sesuaikan implementasi bila nama/bentuk API berbeda
- Refund/chargeback tidak menurunkan paket (diabaikan + log); tangani manual jika terjadi
- Tidak ada pengecekan silang ke Midtrans Status API (`GET /v2/<order_id>/status`) — signature dianggap cukup; pertimbangkan sebagai pertahanan berlapis di Sprint 6
- Fitur paket di luar kuota/masa simpan/watermark belum ditegakkan: unduh ZIP (Sprint 6), tema premium, cover custom
- Belum ada email/kuitansi pembayaran ke organizer; riwayat dibatasi 100 order terbaru
- Order `pending` yang tidak pernah dibayar tetap `pending` di DB (tampil "Kedaluwarsa" setelah 24 jam); bersihkan di cron Sprint 6 jika perlu
- Halaman marketing `/` belum diperbarui dengan tabel harga (di luar scope)
- `MIDTRANS_IS_PRODUCTION` memblokir sandbox di `VERCEL_ENV=production`; jika butuh staging di domain produksi, pakai Preview environment

## 2026-12-09 — Sprint 4: Live slideshow

**Ringkasan:** Halaman `/e/[slug]/live` layar penuh latar hitam: foto saja + QR kecil di pojok kanan
bawah dengan teks "Scan untuk kirim foto", nama pengirim (opsional), watermark "Dibuat dengan Galeri
Tamu" untuk paket yang `watermark: true` di `lib/plans.ts` (Gratis). Feed `GET
/api/events/[slug]/feed?after=<cursor>`: foto approved setelah cursor `(approved_at, id)`, maks 50,
`Cache-Control: public, max-age=2, s-maxage=2`. Klien polling tiap 4 detik; saat dibuka, halaman feed
diminta beruntun sampai habis (foto lama), lalu foto yang datang sesudahnya diputar lebih dulu (urut
kedatangan), setelah itu kembali acak (tiap foto sekali per putaran, tidak pernah sama berturut-turut).
Interval dari `slideshow_settings` (default 6 dtk), crossfade 1 dtk dengan dua layer `<img>`, 3 foto
berikutnya di-preload + `decode()` sebelum tampil. Wake Lock API (diminta ulang saat tab terlihat lagi /
layar diklik). Klik layar atau tombol F = layar penuh; kursor disembunyikan setelah 3 dtk diam.
Dashboard: kartu "Slideshow" (tombol "Buka slideshow", salin link, panduan sambung proyektor/TV) dan
pengaturan "Durasi tiap foto" (4/6/8/10 dtk) + "Nama pengirim di slideshow".

Keputusan yang perlu diketahui:
- **Cursor** = `<approved_at ISO UTC mikrodetik>_<id>` (mis. `2026-12-09T10:00:00.123456Z_01JF…`).
  Teks waktu dibuat Postgres (`to_char`) dan dibaca balik `::timestamptz`, jadi presisi mikrodetik tidak
  hilang lewat Date JS (masalah yang dicatat di Sprint 3). Query keyset `(approved_at, id) > (…)` di atas
  filter `(event_id, status='approved')` = range scan `idx_event_feed`.
- **Jeda pengendapan 1 detik**: feed hanya mengembalikan foto dengan `approved_at < now() - 1s`.
  `approved_at = now()` adalah waktu transaksi *mulai*; tanpa jeda, foto yang commit sedikit lebih lambat
  dari foto lain (3 HP upload bersamaan → job proses paralel) bisa terlewat cursor selamanya.
- **Foto disembunyikan hilang dari layar**: tiap respons feed membawa `hiddenIds` (maks 200 id foto
  `hidden` terbaru, query kedua di `db.batch` yang sama = satu round trip). Jika foto yang sedang tampil
  disembunyikan, layar langsung pindah ke foto berikutnya.
- **Pengaturan ikut tiap respons feed** (`intervalSeconds`, `showGuestName`, `watermark`), jadi mengubah
  durasi/nama atau naik paket (Sprint 5) berlaku tanpa memuat ulang slideshow.
- **Tahan banting**: fetch timeout 10 dtk, gagal → polling melambat (8, 12, maks 15 dtk) dan slideshow
  tetap memutar foto yang sudah termuat (gambar `immutable` di cache browser). Foto yang belum termuat
  ditunggu maks 12 dtk lalu dilewati (tetap di antrean); gagal dimuat 3x saat online (mis. dihapus) →
  dibuang dari antrean. Tidak ada indikator offline di layar (sesuai permintaan "tanpa UI").
- Tipe + default `SlideshowSettings` pindah dari `db/schema.ts` ke `lib/slideshow.ts` (bisa dipakai klien
  tanpa menarik drizzle); nilai default kolom tidak berubah → **tidak ada migrasi**.
- Pengaturan slideshow disimpan dengan merge jsonb (`slideshow_settings || patch`), field `theme` tetap.
- Tidak ada dependency baru.

**File diubah:**
- `lib/slideshow.ts` (baru) + `lib/slideshow.test.ts` (baru, 13 test termasuk simulasi 3 HP) — pengaturan, cursor feed, antrean putar `SlideQueue`
- `lib/photos.ts` — `listFeedPhotos` (keyset + jeda pengendapan + hiddenIds)
- `lib/events.ts` — `getPublicEventBySlug` ikut `plan` + `slideshowSettings`
- `lib/validation.ts` — `feedCursorSchema`, field slideshow di `eventSettingsInputSchema`
- `db/schema.ts` — tipe/default slideshow diimpor dari `lib/slideshow.ts`
- `app/api/events/[slug]/feed/route.ts` (baru) — endpoint feed
- `app/e/[slug]/live/page.tsx` (baru), `components/live-slideshow.tsx` (baru) — halaman + klien slideshow
- `app/(dashboard)/events/photo-actions.ts` — `updateEventSettings` menyimpan durasi + nama pengirim
- `components/event-settings.tsx` — opsi durasi (4 pilihan) + nama pengirim
- `app/(dashboard)/events/[id]/page.tsx` — kartu Slideshow + panduan proyektor

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (32 test), `pnpm build` lolos (dicek AI, tanpa env)
- [x] Uji asap tanpa env (dicek AI, `pnpm start`): `GET /api/events/<slug>/feed?after=abc` → 400 `no-store`; cursor milidetik → 400; slug `A_B` → 404; `/e/<slug>/live` → 200
- [ ] Detail event → kartu "Slideshow" → "Buka slideshow" membuka `/e/<slug>/live` di tab baru: layar hitam, QR + "Scan untuk kirim foto" di pojok kanan bawah; event tanpa foto menampilkan nama acara + "Belum ada foto…"
- [ ] Event paket Gratis → "Dibuat dengan Galeri Tamu" di pojok kiri atas; ubah `plan` ke `basic` (Drizzle Studio) → watermark hilang dalam ±6 dtk tanpa reload
- [ ] Event dengan ±20 foto: foto berganti tiap 6 dtk dengan crossfade halus, tidak pernah layar hitam di antara foto, foto yang sama tidak muncul dua kali berturut-turut
- [ ] DevTools Network: request `feed` tiap ±4 dtk; request kedua dst membawa `?after=…`; header respons `cache-control: public, max-age=2, s-maxage=2`; gambar dimuat dari domain `R2_PUBLIC_URL`
- [ ] **Skenario 3 HP**: slideshow berjalan di laptop, 3 HP scan QR lalu masing-masing upload 5 foto bersamaan (isi nama berbeda) → semua 15 foto muncul (tiap foto sekali, urut masuk) sebelum slideshow kembali ke foto lama; foto pertama muncul ≤10 dtk setelah HP menampilkan "Terkirim"; nama pengirim tampil di kiri bawah
- [ ] Setelah skenario 3 HP: Drizzle Studio → jumlah foto `approved` = jumlah foto yang sudah tampil di layar (tidak ada yang terlewat)
- [ ] Pengaturan → "Durasi tiap foto" 10 dtk → slideshow melambat tanpa reload; "Nama pengirim" Sembunyikan → nama hilang
- [ ] Organizer menyembunyikan foto yang sedang tampil (dari HP, halaman foto) → layar berganti ke foto lain dalam ±6 dtk dan foto itu tidak muncul lagi
- [ ] Moderasi manual: foto baru tidak tampil sampai disetujui; setelah "Setujui" → muncul di slideshow sebagai foto baru
- [ ] DevTools → Network → Offline selama 1 menit → slideshow tetap berganti foto (foto yang sudah termuat); Online lagi → foto yang di-upload selama offline muncul
- [ ] Klik layar → layar penuh; klik lagi → keluar; tekan F → layar penuh; kursor hilang setelah 3 dtk diam
- [ ] Biarkan slideshow 15+ menit di laptop dengan pengaturan tidur 5 menit (dicolok charger) → layar tidak mati (Wake Lock; butuh HTTPS atau localhost)
- [ ] Laptop → HDMI → proyektor/TV, ikuti "Panduan sambung ke proyektor / TV" di dashboard; buka juga di browser Smart TV/Android TV jika ada
- [ ] Buka slideshow di 2 laptop sekaligus → keduanya jalan; log Vercel menunjukkan sebagian request feed dilayani cache (bukan fungsi)

**TODO / belum selesai:**
- Foto yang disembunyikan lalu disetujui lagi tidak kembali ke slideshow yang sedang berjalan (`approved_at` lama, sebelum cursor) sampai halaman dimuat ulang
- Foto yang *dihapus* (bukan disembunyikan) tetap diputar dari cache browser sampai slideshow dimuat ulang (hanya dibuang jika gagal dimuat 3x); untuk menurunkan foto dari layar, sembunyikan dulu
- `hiddenIds` dibatasi 200 id foto tersembunyi terbaru
- Feed belum di-rate-limit (dilindungi cache CDN 2 dtk); pertimbangkan saat hardening Sprint 6
- Tema slideshow premium (`premiumThemes`) belum ada; kolom `theme` sudah disiapkan
- Saat dibuka, event dengan 3.000 foto butuh 60 request feed beruntun sebelum mulai normal (foto pertama tampil setelah request pertama)
- Halaman foto organizer masih belum auto-refresh (TODO Sprint 3 tetap)

## 2026-12-09 — Sprint 3: Album organizer, moderasi, album tamu

**Ringkasan:** Halaman organizer `/events/[id]/photos` dengan tab "Semua", "Menunggu",
"Disembunyikan" (jumlah per tab), grid thumbnail infinite scroll (cursor pagination +
IntersectionObserver), aksi per foto (setujui, sembunyikan, hapus) dan aksi massal (mode "Pilih
banyak" → setujui/sembunyikan, maks 200). Hapus = baris DB dihapus lalu objek R2
(original/display/thumb) dihapus job QStash `/api/jobs/delete-photo`. Lightbox foto display layar
penuh (geser kiri/kanan di HP, panah/Escape di keyboard, preload foto tetangga). Kartu Pengaturan
di detail event: upload dibuka/ditutup, moderasi otomatis/manual, album aktif/nonaktif (langsung
tersimpan). Album publik `/e/[slug]/album`: hanya foto approved, grid + lightbox + "Unduh foto"
(file original), bisa dinonaktifkan organizer; halaman tamu menautkan ke album.

Keputusan yang perlu diketahui:
- **URL gambar: R2 public bucket lewat custom domain** (bukan signed GET URL). Key berisi ULID dan
  isinya tidak pernah berubah, jadi gambar di-cache CDN Cloudflare + browser selamanya
  (`immutable`). Slideshow/album memuat ratusan thumbnail berulang-ulang; signed URL berganti tiap
  request sehingga cache tidak terpakai, dan server harus menandatangani puluhan URL per halaman.
  Konsekuensi: foto yang *disembunyikan* masih bisa dibuka oleh orang yang sudah memegang URL-nya
  (key ULID tidak bisa ditebak). Foto yang *dihapus* objeknya dihapus, tapi salinan di cache edge
  CDN bisa tersisa sampai kedaluwarsa (lihat TODO). Produksi wajib custom domain (r2.dev dibatasi
  rate, tanpa cache).
- Cursor semua daftar = `id` foto terakhir, urut `id DESC` (ULID = waktu upload). Tidak memakai
  `approved_at`: presisinya mikrodetik (Date JS milidetik) dan persetujuan massal memberi nilai yang
  sama ke banyak baris, jadi cursor berbasis waktu bisa melewatkan foto. Filter
  `(event_id, status)` tetap memakai prefix `idx_event_feed`; sort per event (maks 3.000) murah.
- Kepemilikan: semua Server Action di `app/(dashboard)/events/photo-actions.ts` validasi Zod →
  `requireUser` → `getOwnedEvent` (filter `owner_id`) → query foto selalu difilter `event_id`.
  Daftar organizer dimuat lewat Server Action (`loadPhotos`); album publik lewat route handler GET.
- Transisi status: setujui hanya dari `pending|hidden`, sembunyikan dari `pending|approved`; foto
  `uploading/processing` tidak bisa dimoderasi/dihapus (job proses gambar bisa menulis objek
  setelahnya). `approved_at` memakai nilai lama jika ada (`coalesce`) supaya foto yang disembunyikan
  lalu disetujui lagi tidak dianggap "foto baru" oleh slideshow.
- Mengubah moderasi ke otomatis TIDAK menyetujui foto yang sudah `pending`; organizer menyetujuinya
  (bisa "Pilih banyak" → "Pilih semua").
- Unduh foto: `fetch` → blob → `<a download>` (atribut `download` diabaikan untuk URL lintas
  origin). Butuh CORS GET di bucket (sudah ada di `pnpm r2:cors`); jika gagal, gambar dibuka di tab baru.
- Tidak ada dependency baru (lightbox, swipe, infinite scroll ditulis sendiri).
- Kolom baru `events.album_enabled BOOLEAN NOT NULL DEFAULT true` (migrasi `0001_album_enabled.sql`).

**File diubah:**
- `db/schema.ts`, `db/migrations/0001_album_enabled.sql` (+ meta) — kolom `album_enabled`
- `lib/gallery.ts` (baru) + `lib/gallery.test.ts` (baru) — tab, status, tipe item, validasi cursor & key objek
- `lib/photos.ts` — list organizer/album (cursor), hitung per status, moderasi massal, hapus baris
- `lib/r2.ts` — `deleteObject`; `lib/qstash.ts` — `publishDeletePhoto`, helper header bypass
- `lib/validation.ts` — schema Zod aksi organizer, pengaturan event, job hapus, cursor
- `lib/events.ts` — `getPublicEventBySlug` ikut `albumEnabled`
- `lib/use-infinite-list.ts` (baru) — hook infinite scroll berbasis cursor
- `app/(dashboard)/events/photo-actions.ts` (baru) — Server Actions muat/moderasi/hapus/pengaturan
- `app/(dashboard)/events/[id]/photos/page.tsx` (baru) — halaman foto organizer
- `app/(dashboard)/events/[id]/page.tsx` — kartu Foto tamu, Pengaturan, Album untuk tamu
- `app/api/jobs/delete-photo/route.ts` (baru) — job hapus objek R2 (signature QStash, idempoten)
- `app/api/events/[slug]/album/route.ts` (baru), `app/e/[slug]/album/page.tsx` (baru) — album publik
- `app/e/[slug]/page.tsx` — link "Lihat album foto acara"
- `components/photo-manager.tsx`, `components/lightbox.tsx`, `components/event-settings.tsx`, `components/public-album.tsx` (baru)
- `.env.example` — catatan custom domain `R2_PUBLIC_URL`

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (19 test), `pnpm build` lolos (dicek AI, tanpa env)
- [x] Uji asap tanpa env (dicek AI, `pnpm start`): `POST /api/jobs/delete-photo` tanpa signature → 401; `GET /api/events/<slug>/album?cursor=abc` → 400; `/events/<id>/photos` tanpa login → redirect `/login`
- [ ] `pnpm db:migrate` → kolom `album_enabled` ada di tabel `events` (nilai `true` untuk event lama)
- [ ] Upload ±60 foto (Sprint 2), buka detail event → kartu "Foto tamu" menampilkan jumlah tampil/menunggu/disembunyikan; klik "Kelola foto" → `/events/<id>/photos`
- [ ] Tab "Semua": grid 48 foto pertama, scroll ke bawah → "Memuat foto…" lalu foto berikutnya muncul tanpa duplikat; DevTools Network: request kedua membawa cursor (bukan offset)
- [ ] Klik foto → lightbox foto besar; panah kiri/kanan dan Escape bekerja; di HP geser kiri/kanan pindah foto
- [ ] Di lightbox klik "Sembunyikan" → status "Disembunyikan", thumbnail jadi pudar, jumlah tab "Disembunyikan" naik; buka `/e/<slug>/album` → foto itu tidak ada
- [ ] Tab "Disembunyikan" → buka foto → "Setujui" → foto hilang dari tab itu dan muncul lagi di album
- [ ] Lightbox → "Hapus" → tombol jadi "Yakin?" → ketuk lagi → "Foto dihapus."; cek bucket R2: `original/display/thumb/<photoId>` hilang (lokal: QStash dev server memanggil job)
- [ ] Pengaturan → Moderasi "Manual" → upload foto baru → buka halaman foto (langsung tab "Menunggu", badge kuning); tombol hijau "Setujui" di bawah thumbnail → foto pindah ke Semua/album
- [ ] "Pilih banyak" → pilih 5 foto (atau "Pilih semua") → "Setujui"/"Sembunyikan" di bar bawah → pesan "5 foto disetujui." dan jumlah tab berubah
- [ ] Buka halaman foto di HP (atau DevTools mode Android ±360px): tombol setujui/sembunyikan mudah diketuk, bar bawah tidak menutupi foto terakhir, lightbox tidak membuat halaman belakang ikut scroll
- [ ] Pengaturan → Upload "Ditutup" → `/e/<slug>` menampilkan "Upload foto untuk acara ini sudah ditutup."; "Dibuka" lagi → form upload kembali
- [ ] Pengaturan → Album "Nonaktif" → `/e/<slug>/album` menampilkan "Album acara ini belum dibuka…", link album di `/e/<slug>` hilang, `GET /api/events/<slug>/album?cursor=<id>` → 403
- [ ] Album aktif, buka `/e/<slug>/album` di HP → grid, scroll memuat lebih banyak, lightbox, "Unduh foto" menyimpan file `<slug>-<id>.webp|jpg` (uji Android Chrome + iPhone Safari)
- [ ] Login akun lain → buka `/events/<id>/photos` milik akun pertama → 404; panggil Server Action dengan eventId milik orang lain (mis. ubah eventId di DevTools) → "Event tidak ditemukan."

**TODO / belum selesai:**
- Salinan foto yang dihapus bisa tersisa di cache edge CDN custom domain R2 sampai kedaluwarsa; jika perlu hapus seketika, tambahkan purge cache Cloudflare (API) di job `delete-photo` (Sprint 6)
- Jika publish job hapus gagal, objek R2 tertinggal (baris DB sudah hilang, error di log); bersihkan di cron Sprint 6 (mis. list prefix `events/<id>/` dan hapus key tanpa baris)
- Halaman foto organizer tidak auto-refresh; foto baru dimuat lewat tombol "Perbarui" (pertimbangkan polling ringan saat Sprint 4)
- Aksi massal hapus belum ada (tidak diminta); hapus per foto saja
- Album publik belum di-rate-limit (read-only, hanya foto approved); tambahkan saat hardening Sprint 6 jika perlu
- Event lama sebelum migrasi otomatis `album_enabled = true` (album langsung bisa dibuka); ubah default jika user ingin album nonaktif sampai acara selesai

## 2026-12-09 — Sprint 2: Upload foto tamu (R2 + QStash)

**Ringkasan:** Halaman tamu `/e/[slug]` sekarang bisa upload: nama tamu opsional (localStorage),
tombol "Ambil Foto" (kamera) dan "Pilih dari Galeri" (multi). Foto dikompres di browser
(browser-image-compression, maks 2560px, target 1,5 MB, webp atau jpeg jika browser tidak bisa
encode webp, orientasi EXIF diterapkan, metadata/GPS dibuang), lalu antrean klien (maks 3 paralel,
progres per foto, retry 3x backoff 1/2/4 dtk + jitter, berhenti saat offline dan lanjut otomatis saat
online). Presign `POST /api/events/[slug]/uploads` (Zod, rate limit Upstash per guest_token 60/10 mnt
dan per IP 600/10 mnt, cek upload_open + kuota, baris `photos` status `uploading`, presigned PUT
10 menit). `POST /api/photos/[id]/complete` cek objek ada di R2 (HEAD) → `processing` → publish
QStash (retries 3). `/api/jobs/process-image` verifikasi signature, idempoten, sharp display 1600px +
thumb 400px webp → `approved`/`pending`; gagal → `process_attempts`+1 dan 500 (QStash mengulang),
gagal ke-3 / file bukan gambar / pengiriman terakhir → `failed`.

Keputusan yang perlu diketahui:
- Kuota dicek atomik: `db.batch` (satu transaksi neon-http) mengunci baris event `FOR UPDATE` lalu
  `INSERT ... SELECT` bersyarat, jadi upload serentak di foto terakhir tidak melewati `photo_limit`.
  Foto `failed` tidak dihitung kuota; foto `uploading` dihitung.
- `lib/quota.ts` berisi aturan murni (tanpa DB) agar test kuota developer bisa jalan di Vitest;
  operasi DB di `lib/photos.ts`. Test kuota belum ditulis (sesuai aturan: ditulis developer).
- Runtime Node.js: dengan `cacheComponents: true`, Next 16 MENOLAK `export const runtime = 'nodejs'`
  (lihat docs `route-segment-config/runtime.md`). Route handler selalu Node.js; ada komentar di
  route job. Ditambah `maxDuration = 60`.
- Key original memakai ekstensi asli (`.webp` atau `.jpg`); display/thumb selalu `.webp`.
- Content-Type dan Content-Length ikut ditandatangani di presigned URL (ukuran/jenis tidak bisa diganti).
- URL presign kedaluwarsa → klien minta URL baru dengan `photoId` yang sama (kuota tidak terpakai dua kali).
- QStash: `deduplicationId = process-image-{photoId}`; URL tujuan dari `jobBaseUrl()` (lihat
  `lib/qstash.ts`); header `x-vercel-protection-bypass` dikirim jika `VERCEL_AUTOMATION_BYPASS_SECRET` ada.
- Cookie `guest_token` di-set `proxy.ts` untuk `/e/*` (cadangan: route uploads juga membuatnya).
- Rate limit dimatikan di development jika env Upstash Redis kosong; di produksi wajib (error 500).
- Dependency baru (semua dari stack CLAUDE.md): `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`,
  `@upstash/qstash`, `@upstash/redis`, `@upstash/ratelimit`, `sharp`, `browser-image-compression`.

**File diubah:**
- `lib/upload-rules.ts` (baru) — konstanta upload bersama klien/server, tipe `UploadTicket`/`ApiError`
- `lib/r2.ts` (baru) — klien R2, key builder, presign PUT, head/get/put object, URL publik
- `lib/quota.ts` (baru) — aturan kuota murni (`checkUploadAllowed`, `remainingPhotos`)
- `lib/photos.ts` (baru) — reservasi atomik, query tamu, update status job
- `lib/guest.ts`, `lib/ratelimit.ts`, `lib/qstash.ts`, `lib/image.ts` (baru) — cookie tamu, rate limit, QStash, sharp
- `lib/upload-queue.ts` (baru) — antrean upload klien (kompresi, retry, offline)
- `lib/validation.ts` — `photoIdSchema`, `uploadRequestSchema`, `processImageJobSchema`
- `lib/events.ts` — `getPublicEventBySlug` ikut mengambil cover, photo_limit, moderation_mode
- `app/api/events/[slug]/uploads/route.ts`, `app/api/photos/[id]/complete/route.ts`, `app/api/jobs/process-image/route.ts` (baru)
- `app/e/[slug]/page.tsx`, `components/guest-uploader.tsx` (baru) — halaman + UI upload tamu
- `proxy.ts` — set cookie `guest_token` di `/e/*`
- `scripts/r2-cors.mjs` (baru), `package.json` (`pnpm r2:cors` + dependency), `.env.example`

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (15 test), `pnpm build` lolos (dicek AI, tanpa env)
- [x] Uji asap tanpa env (dicek AI, `pnpm start`): job tanpa signature → 401; body upload invalid → 400 pesan Indonesia; complete tanpa cookie → 401; `/e/<slug>` mengirim `Set-Cookie: guest_token`
- [ ] Buat bucket R2, isi `R2_*` di `.env.local`, aktifkan akses publik (r2.dev atau custom domain) → isi `R2_PUBLIC_URL`
- [ ] `pnpm r2:cors` → mencetak aturan CORS dengan origin `http://localhost:3000`
- [ ] Set `QSTASH_DEV=true` di `.env.local`, `pnpm dev`, buka `http://localhost:3000/e/<slug>` → nama + tanggal acara, input nama, tombol "Ambil Foto" & "Pilih dari Galeri"
- [ ] Ketik nama, muat ulang halaman → nama masih terisi
- [ ] Pilih 10 foto dari galeri → tiap foto: "Mengecilkan foto…" → "Mengirim xx%" (bar progres) → "Terkirim"; maks 3 bersamaan; lalu layar "Foto terkirim!" + tombol "Upload lagi"
- [ ] Drizzle Studio (`pnpm db:studio`): 10 baris `photos` status `approved`, `display_key`/`thumb_key`/`width`/`height`/`size_bytes` terisi, `guest_name` sesuai input
- [ ] Bucket R2 berisi `events/<eventId>/original|display|thumb/<photoId>.*`; buka `R2_PUBLIC_URL/<display_key>` → gambar 1600px tampil tegak (uji foto portrait dari HP)
- [ ] Ubah `moderation_mode` event ke `manual` (Drizzle Studio), upload lagi → status `pending`, `approved_at` kosong, teks sukses menyebut "setelah disetujui penyelenggara"
- [ ] DevTools > Network > Offline saat upload berjalan → status "Menunggu sinyal…"; kembali Online → lanjut sampai "Terkirim" tanpa pilih ulang
- [ ] Set `photo_limit` event = jumlah foto + 1, pilih 3 foto → 1 terkirim, sisanya "Kuota foto acara ini sudah penuh." dan tombol pilih foto hilang; muat ulang → halaman menampilkan "Kuota foto acara ini sudah penuh."
- [ ] Set `upload_open = false` → halaman menampilkan "Upload foto untuk acara ini sudah ditutup."
- [ ] Upload file `.txt` diganti nama jadi `.jpg` → foto itu "Format foto ini tidak didukung di HP ini.", foto lain tetap jalan
- [ ] Isi `UPSTASH_REDIS_*`, pilih >60 foto sekaligus → sebagian "Sinyal lemah, mencoba lagi…" lalu gagal dengan tombol coba lagi (rate limit 60/10 menit per tamu)
- [ ] QStash asli: deploy preview Vercel dengan env R2/Upstash/QStash, aktifkan "Protection Bypass for Automation" → upload dari HP → foto `approved` (lihat log QStash di console Upstash)
- [ ] Tambahkan URL preview ke `R2_CORS_ORIGINS`, jalankan `pnpm r2:cors` lagi, upload dari HP (Android Chrome + iPhone Safari) lewat URL preview

**TODO / belum selesai:**
- Test Vitest untuk `lib/quota.ts` belum ada (ditulis developer sesuai aturan CLAUDE.md)
- Baris `photos` yang tertinggal di `uploading` (tamu menutup halaman sebelum PUT selesai) tetap memakan kuota; bersihkan di cron Sprint 6 (mis. hapus `uploading` > 1 jam + objek R2-nya)
- Upload cover event oleh organizer belum ada (halaman tamu sudah menampilkan cover jika `cover_key` terisi)
- Antrean klien hanya bertahan selama halaman terbuka (tidak disimpan ke IndexedDB); tamu diberi peringatan `beforeunload` saat masih mengirim
- Foto HEIC di Android Chrome tidak bisa didekode browser → ditandai gagal; iPhone Safari biasanya otomatis mengonversi ke JPEG
- Wildcard origin `*.vercel.app` di CORS R2 belum diverifikasi; pakai origin eksplisit (URL produksi + alias branch preview)
- Belum ada tampilan foto/thumbnail untuk organizer (Sprint 3)

## 2026-12-09 — Catatan: uji manual ditunda

**Ringkasan:** Atas permintaan user, uji manual ditunda sampai semua sprint (1–6) selesai.
Sesi berikutnya langsung lanjut ke sprint yang diminta tanpa menunggu checklist sprint
sebelumnya diverifikasi. Aturan ini dicatat di `CLAUDE.md` bagian "Cara kerja".

**File diubah:**
- `CLAUDE.md` — aturan penundaan uji manual

**Checklist cek manual:**
- [ ] Setelah Sprint 6 selesai, jalankan semua checklist `- [ ]` di file ini dari sprint terlama ke terbaru

**TODO / belum selesai:**
- Lanjut Sprint 2 (upload tamu ke R2 + proses gambar lewat QStash) saat diminta

## 2026-12-09 — Sprint 1: Fondasi (scaffold, Neon, Auth.js, CRUD event, QR)

**Ringkasan:** Scaffold Next.js 16.5 (App Router, TS strict, Tailwind v4, shadcn/ui base-nova,
pnpm). Drizzle + Neon (neon-http di runtime, `DATABASE_URL_UNPOOLED` untuk drizzle-kit) dengan
schema lengkap + migrasi awal. Auth.js v5 (Google + magic link via Resend, sesi database).
Dashboard `/events`: daftar, buat, detail, ubah event; slug otomatis + unik + bisa diedit; link
`/e/[slug]` + QR PNG yang bisa diunduh. `lib/plans.ts` sebagai sumber kebenaran paket. `.env.example`,
`vercel.json` (sin1), test Vitest. Belum ada upload, slideshow, atau pembayaran.

Keputusan yang perlu diketahui:
- Magic link dikirim lewat Resend (provider bawaan Auth.js, cukup `fetch`, tanpa dependency
  tambahan). Tanpa `AUTH_RESEND_KEY` di development, link login dicetak di terminal `pnpm dev`.
- Google memakai `allowDangerousEmailAccountLinking` supaya user yang dulu masuk via magic link bisa
  masuk via Google dengan email sama (email Google sudah terverifikasi).
- `storage_expires_at` = awal hari acara (WIB) + (masa simpan paket + 1 hari); dihitung ulang saat
  tanggal acara diubah.
- QR dibuat di server (`qrcode.toDataURL`, 1024px), jadi library qrcode tidak masuk bundle klien.
- Tambahan di luar DDL brief: `payments.created_at`, index `idx_events_owner (owner_id, created_at)`
  untuk daftar event dashboard, dan default `slideshow_settings`.
- `/e/[slug]` hanya placeholder (nama + tanggal event) supaya scan QR tidak 404; form upload di Sprint 2.

**File diubah:**
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `AGENTS.md`, `README.md`, `.gitignore` — scaffold create-next-app + script `typecheck/test/db:*`; `.env.example` tidak di-ignore
- `components.json`, `components/ui/*`, `app/globals.css`, `lib/utils.ts` — shadcn/ui (button, input, label, card, badge)
- `db/schema.ts`, `db/index.ts`, `drizzle.config.ts`, `db/migrations/0000_init.sql` — schema, koneksi, migrasi awal
- `lib/auth.ts`, `lib/session.ts`, `proxy.ts`, `app/api/auth/[...nextauth]/route.ts` — Auth.js + proteksi dashboard
- `app/login/*` — halaman masuk (Google + email), halaman "cek email"
- `lib/plans.ts`, `lib/slug.ts`, `lib/validation.ts`, `lib/events.ts`, `lib/format.ts`, `lib/url.ts`, `lib/db-errors.ts` — logika inti
- `app/(dashboard)/layout.tsx`, `app/(dashboard)/events/{page,actions}.tsx|ts`, `events/new`, `events/[id]`, `events/[id]/edit` — dashboard
- `components/event-form.tsx`, `components/event-qr.tsx`, `components/copy-button.tsx`
- `app/(marketing)/page.tsx` (menggantikan `app/page.tsx`), `app/layout.tsx`, `app/e/[slug]/page.tsx`
- `lib/plans.test.ts`, `lib/slug.test.ts`, `vitest.config.mts`
- `.env.example`, `vercel.json`, `CLAUDE.md` (perintah + catatan Next 16)

**Checklist cek manual:**
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` (15 test), `pnpm build` lolos (dicek AI, tanpa env)
- [ ] Buat project Neon region Singapore (aws-ap-southeast-1), isi `DATABASE_URL` (pooled) dan `DATABASE_URL_UNPOOLED` di `.env.local`, lalu `pnpm db:migrate` → 7 tabel muncul di Neon console
- [ ] Isi `AUTH_SECRET` (`npx auth secret`) lalu `pnpm dev`, buka http://localhost:3000/events → diarahkan ke `/login?callbackUrl=%2Fevents`
- [ ] Masuk via email: isi email → halaman "Cek email Anda"; salin link dari terminal `pnpm dev` (atau inbox jika Resend diisi) → masuk ke `/events`
- [ ] Masuk via Google (isi `AUTH_GOOGLE_ID/SECRET`, redirect URI `http://localhost:3000/api/auth/callback/google`) → masuk ke `/events`
- [ ] Klik "Buat event", ketik "Pernikahan Andi & Siti" → slug otomatis `pernikahan-andi-siti`; pilih tanggal → Buat event → halaman detail, paket "Gratis", foto 0 / 50
- [ ] Buat event kedua dengan nama sama tanpa mengubah slug → slug jadi `pernikahan-andi-siti-2`
- [ ] Buat event dengan slug manual yang sudah dipakai → pesan "Slug sudah dipakai event lain"
- [ ] Di detail: "Salin" menyalin link, "Buka" membuka `/e/<slug>` (nama + tanggal tampil), "Unduh PNG" mengunduh `qr-<slug>.png`; scan QR dengan HP → membuka link yang sama
- [ ] "Ubah": ganti nama/tanggal/slug → tersimpan; "Disimpan sampai" ikut berubah saat tanggal diganti
- [ ] Login dengan akun lain lalu buka URL `/events/<id>` milik akun pertama → 404
- [ ] Deploy preview Vercel (lihat langkah di ringkasan sesi) → alur buat event + unduh QR berjalan di URL Vercel

**TODO / belum selesai:**
- Repo belum `git init` / belum di-push ke GitHub (dibutuhkan untuk menghubungkan ke Vercel)
- Migrasi belum dijalankan ke Neon (butuh kredensial user)
- Upload, pemrosesan gambar, slideshow, moderasi, pembayaran, cron: Sprint 2–6
- Hapus event belum ada (tidak diminta di Sprint 1); pertimbangkan saat Sprint 3/6 karena terkait hapus objek R2
- Domain pengirim Resend perlu diverifikasi sebelum produksi; `AUTH_EMAIL_FROM` default `onboarding@resend.dev` hanya bisa kirim ke email pemilik akun Resend
- Upgrade Vercel CLI lokal (65.4.0 → terbaru) disarankan

## 2026-12-09 — Setup: CLAUDE.md

**Ringkasan:** Membuat `CLAUDE.md` dari brief produk dan file log ini. Belum ada kode aplikasi.

**File diubah:**
- `CLAUDE.md` — konteks proyek, arsitektur, aturan, dan kewajiban baca brief + log tiap sesi
- `docs/updates.md` — file log ini

**Checklist cek manual:**
- [ ] Buka `CLAUDE.md`, pastikan isinya sesuai dengan maksud brief
- [ ] Mulai sesi Claude baru dan pastikan Claude membaca `docs/brief.md` dan `docs/updates.md` sebelum mengerjakan tugas

**TODO / belum selesai:**
- Sprint 1 belum dimulai (scaffold Next.js, Neon, Auth.js, CRUD event, QR, deploy Vercel)
- Tambahkan perintah dev/build/lint/test ke `CLAUDE.md` setelah scaffold dibuat
