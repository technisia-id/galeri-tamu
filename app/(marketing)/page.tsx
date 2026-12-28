import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Heart,
  Lock,
  MonitorPlay,
  QrCode,
  ShieldCheck,
  Smartphone,
  SignalLow,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/dashboard/brand";
import { HeroDemo } from "@/components/landing/hero-demo";
import { Playground } from "@/components/landing/playground";
import { Reveal } from "@/components/landing/reveal";
import { RotatingWord } from "@/components/landing/rotating-word";
import { Polaroid, type SceneId } from "@/components/landing/scenes";
import { QrVisual, ScreenVisual, UploadVisual } from "@/components/landing/step-visuals";
import { SiteFooter } from "@/components/site-footer";
import { COMPANY } from "@/lib/company";
import { formatRupiah, formatStorageDays, PLAN_IDS, PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

const HERO_WORDS = [
  { text: "nikahan", className: "text-coral" },
  { text: "wisuda", className: "text-lagoon" },
  { text: "ultah si kecil", className: "text-[#c97a0c]" },
  { text: "acara kantor", className: "text-[#5b4bc4]" },
  { text: "reuni SMA", className: "text-coral" },
] as const;

const STRIP: { scene: SceneId; caption: string }[] = [
  { scene: "pelaminan", caption: "akhirnya sah! 💍" },
  { scene: "geng", caption: "gank SMA reuni" },
  { scene: "kue", caption: "tiup lilinnya~" },
  { scene: "toga", caption: "lulus juga 🎓" },
  { scene: "joget", caption: "om joget duluan" },
  { scene: "bunga", caption: "dari Tante Sari" },
  { scene: "makan", caption: "prasmanan ronde 2" },
  { scene: "kembangapi", caption: "momen puncak ✨" },
  { scene: "selfie", caption: "wefie dulu!" },
  { scene: "kado", caption: "kado dari kantor" },
];

const PLAN_NOTES: Record<PlanId, { tag: string; cta: string }> = {
  free: { tag: "Coba dulu", cta: "Mulai gratis" },
  basic: { tag: "Pas untuk resepsi", cta: "Pilih Basic" },
  premium: { tag: "Untuk acara besar", cta: "Pilih Premium" },
};

const FAQ: { q: string; a: string }[] = [
  {
    q: "Apakah tamu perlu instal aplikasi atau daftar akun?",
    a: "Tidak. Tamu cukup scan QR pakai kamera HP, halaman upload terbuka di browser, lalu pilih foto dan kirim. Nama boleh diisi, boleh juga tidak.",
  },
  {
    q: "Bagaimana kalau ada foto yang kurang pantas?",
    a: "Pilih mode moderasi manual: foto baru masuk antrean dan baru tampil di layar setelah Anda setujui dari HP. Foto yang sudah tampil juga bisa disembunyikan kapan saja.",
  },
  {
    q: "Sinyal di gedung sering jelek. Apakah tetap bisa?",
    a: "Bisa. Foto dikompres dulu di HP supaya ringan, dikirim satu per satu, dan diulang otomatis kalau sinyal putus. Halaman tamu juga dibuat ringan supaya lancar di HP Android harga terjangkau.",
  },
  {
    q: "Bagaimana cara menampilkan slideshow di layar acara?",
    a: "Buka link slideshow di laptop yang tersambung ke proyektor atau TV, lalu tekan layar penuh. Foto baru otomatis muncul duluan, tidak perlu diatur operator.",
  },
  {
    q: "Berapa lama foto disimpan?",
    a: `Tergantung paket: ${PLAN_IDS.map((id) => `${PLANS[id].name} ${formatStorageDays(PLANS[id].storageDays)}`).join(", ")} setelah hari acara. Unduh semua foto sebelum masa simpan habis.`,
  },
  {
    q: "Bayarnya bagaimana? Ada langganan bulanan?",
    a: `Tidak ada langganan. Bayar sekali per acara lewat ${COMPANY.paymentMethods} melalui ${COMPANY.paymentGateway}. Paket langsung aktif setelah pembayaran terkonfirmasi.`,
  },
  {
    q: "Siapa yang bisa melihat foto?",
    a: "Foto dapat dilihat oleh penyelenggara acara, ditampilkan di layar slideshow acara, dan dapat dilihat tamu lain melalui tautan album publik apabila fitur album publik diaktifkan oleh penyelenggara.",
  },
  {
    q: "Bagaimana menghapus foto saya?",
    a: `Anda dapat meminta penyelenggara acara untuk langsung menghapus foto dari dashboard, atau mengirim permintaan ke ${COMPANY.email} dengan menyebutkan nama/tautan acara serta foto yang dimaksud. Tim kami akan merespons maksimal 3×24 jam kerja.`,
  },
  {
    q: `Kenapa nama penerima pembayaran ${COMPANY.transitionPayeeName}?`,
    a: `${COMPANY.brandName} adalah produk ${COMPANY.legalName}. Selama masa transisi administratif hingga rekening dan akun merchant atas nama perusahaan aktif sepenuhnya, pembayaran melalui ${COMPANY.paymentGateway} diterima atas nama ${COMPANY.transitionPayeeName} (${COMPANY.transitionPayeeRole}).`,
  },
];

function planFeatures(id: PlanId): { text: string; on: boolean }[] {
  const p = PLANS[id];
  return [
    { text: `${p.photoLimit.toLocaleString("id-ID")} foto`, on: true },
    { text: `Disimpan ${formatStorageDays(p.storageDays)}`, on: true },
    { text: p.watermark ? "Watermark di slideshow" : "Slideshow tanpa watermark", on: !p.watermark },
    { text: "Unduh semua (ZIP)", on: p.zipDownload },
    { text: "Tema slideshow premium", on: p.premiumThemes },
    { text: "Cover event custom", on: p.customCover },
  ];
}

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

function buildStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${COMPANY.url}/#organization`,
        name: COMPANY.legalName,
        alternateName: COMPANY.brandName,
        url: COMPANY.url,
        logo: `${COMPANY.url}/apple-icon.png`,
        email: COMPANY.email,
        telephone: `+62-${COMPANY.supportPhoneDisplay.replace(/^0/, "")}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: COMPANY.addressFull,
          addressLocality: "Cikarang Utara",
          addressRegion: "Jawa Barat",
          addressCountry: "ID",
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: COMPANY.email,
          url: `${COMPANY.url}/kontak`,
          availableLanguage: ["Indonesian"],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${COMPANY.url}/#website`,
        url: COMPANY.url,
        name: COMPANY.brandName,
        inLanguage: "id-ID",
        publisher: { "@id": `${COMPANY.url}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: COMPANY.brandName,
        url: COMPANY.url,
        applicationCategory: "PhotographyApplication",
        operatingSystem: "Web",
        inLanguage: "id-ID",
        description:
          "Aplikasi web untuk mengumpulkan foto tamu acara lewat QR code, menampilkan slideshow langsung di layar, dan menyimpannya dalam satu album.",
        offers: PLAN_IDS.map((id) => {
          const plan = PLANS[id];
          return {
            "@type": "Offer",
            name: `Paket ${plan.name}`,
            price: plan.priceIdr,
            priceCurrency: "IDR",
            availability: "https://schema.org/InStock",
            url: `${COMPANY.url}/#harga`,
            description: `Hingga ${plan.photoLimit.toLocaleString("id-ID")} foto, disimpan ${formatStorageDays(plan.storageDays)} setelah acara.`,
          };
        }),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };
}

export default function HomePage() {
  const jsonLd = buildStructuredData();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <PhotoStrip />
        <Problem />
        <HowItWorks />
        <DemoSection />
        <ForEveryone />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter showMarketingLinks />
    </>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center">
          <BrandLogo className="h-9" />
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 text-sm font-semibold text-ink-soft md:flex">
          <a href="#cara-kerja" className="transition-colors hover:text-ink">Cara kerja</a>
          <Link href="/demo" className="transition-colors hover:text-ink">Feed Publik</Link>
          <a href="#harga" className="transition-colors hover:text-ink">Harga</a>
          <a href="#tanya" className="transition-colors hover:text-ink">Tanya jawab</a>
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-semibold hover:bg-ink/5 sm:inline-flex">
            Masuk
          </Link>
          <Link
            href="/events"
            className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-coral"
          >
            Buat event
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_30%,transparent)] bg-[radial-gradient(var(--color-paper-deep)_1.4px,transparent_1.4px)] [background-size:22px_22px]"
      />
      <div aria-hidden className="pointer-events-none absolute -top-32 -right-24 size-[28rem] rounded-full bg-marigold/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-1/2 -left-40 size-96 rounded-full bg-coral/15 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:pt-16 lg:pb-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-3.5 py-1.5 text-sm font-semibold">
            <span className="size-2 animate-live rounded-full bg-lagoon" />
            Tanpa aplikasi · tanpa daftar akun
          </p>
          <h1 className="mt-6 font-display text-[clamp(2.7rem,7.5vw,4.8rem)] leading-[1.02] font-semibold tracking-tight [font-variation-settings:'SOFT'_100]">
            Kenang
            <br />
            <span className="italic">
              <RotatingWord words={HERO_WORDS} />
            </span>
            <br />
            dari ratusan sudut.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            Tamu cukup scan QR di meja, pilih foto dari HP, lalu kirim. Fotonya langsung tampil di
            layar acara, dan semuanya terkumpul jadi <strong className="text-ink">satu album untuk Anda</strong>.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/events"
              className="group inline-flex items-center gap-2 rounded-full bg-coral px-7 py-4 text-lg font-semibold text-white shadow-[0_6px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_0_0_var(--color-ink)] active:translate-y-1 active:shadow-none"
            >
              Buat event gratis
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#cara-kerja"
              className="rounded-full px-5 py-4 text-lg font-semibold underline decoration-marigold decoration-[3px] underline-offset-[6px] transition-colors hover:text-coral"
            >
              Lihat cara kerjanya
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-soft">
            {[
              `Gratis untuk ${PLANS.free.photoLimit} foto`,
              "Bayar sekali, tanpa langganan",
              "QRIS & e-wallet",
            ].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-lagoon" strokeWidth={3} />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <p
            aria-hidden
            className="absolute -top-9 right-2 hidden rotate-3 font-hand text-2xl text-ink-soft sm:block"
          >
            psst, demo ini bisa diklik ↓
          </p>
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}

function PhotoStrip() {
  return (
    <section className="relative overflow-hidden border-y border-ink/10 bg-paper-deep/70 py-8">
      <h2 className="sr-only">Contoh foto kiriman tamu</h2>
      <div aria-hidden className="flex w-max animate-marquee gap-6 hover:[animation-play-state:paused]">
        {[...STRIP, ...STRIP].map((p, i) => (
          <Polaroid
            key={i}
            scene={p.scene}
            caption={p.caption}
            className="w-36 shrink-0 text-xl transition-transform duration-300 hover:scale-110 sm:w-44 sm:text-2xl"
            style={{ rotate: `${i % 3 === 0 ? -4 : i % 3 === 1 ? 3 : -1}deg` }}
          />
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-linear-to-r from-paper to-transparent sm:w-32" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-linear-to-l from-paper to-transparent sm:w-32" />
    </section>
  );
}

function Bubble({
  from,
  side,
  children,
  time,
  delay,
}: {
  from?: string;
  side: "left" | "right";
  children: React.ReactNode;
  time: string;
  delay: number;
}) {
  return (
    <Reveal delay={delay} className={cn("flex", side === "right" ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[82%] rounded-2xl px-3.5 py-2 text-[15px] shadow-sm",
          side === "right" ? "rounded-tr-sm bg-[#dcf3d0]" : "rounded-tl-sm bg-white",
        )}
      >
        {from ? <p className="text-xs font-bold text-lagoon">{from}</p> : null}
        <div>{children}</div>
        <p className="mt-0.5 text-right text-[10px] text-ink-soft">{time}</p>
      </div>
    </Reveal>
  );
}

function Problem() {
  return (
    <section className="mx-auto max-w-6xl overflow-x-clip px-4 py-24 sm:px-6 lg:py-32">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <p className="font-hand text-3xl text-coral">Jujur saja…</p>
          <h2 className="mt-2 font-display text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">
            Foto terbaik acara Anda ada di HP tamu.{" "}
            <span className="text-ink-soft italic">Dan biasanya tetap di sana.</span>
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">
            Tamu memotret dari sudut yang tak terjangkau fotografer: meja keluarga, tawa teman lama,
            si kecil yang joget di depan panggung. Sayangnya fotonya tercecer di ratusan HP dan grup
            WA, dikompres sampai buram, lalu terlupakan.
          </p>
          <div className="mt-8 flex gap-4 rounded-2xl border-2 border-dashed border-lagoon/40 bg-lagoon/5 p-5">
            <Heart className="mt-0.5 size-6 shrink-0 text-lagoon" />
            <div>
              <p className="font-semibold text-lagoon">Dengan Galeri Tamu</p>
              <p className="mt-1 text-ink-soft">
                Semua foto terkumpul di satu tempat saat acara masih berlangsung, bukan tiga bulan
                kemudian.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={150} className="relative">
          <div aria-hidden className="absolute -inset-4 -z-10 rotate-2 rounded-[2.5rem] bg-marigold/30" />
          <div className="overflow-hidden rounded-[2rem] border-2 border-ink bg-[#efe6d8] shadow-[8px_8px_0_0_var(--color-ink)]">
            <div className="flex items-center gap-3 bg-lagoon px-4 py-3 text-white">
              <span className="grid size-10 place-items-center rounded-full bg-white/20 text-lg">💍</span>
              <div>
                <p className="font-semibold">Keluarga Besar Rara</p>
                <p className="text-xs text-white/75">148 anggota</p>
              </div>
            </div>
            <div className="space-y-2.5 p-4" aria-label="Contoh percakapan grup">
              <Bubble from="Tante Rina" side="left" time="21.04" delay={100}>
                Yang punya foto pas lempar bunga kirim sini ya 🙏
              </Bubble>
              <Bubble from="Om Budi" side="left" time="21.30" delay={300}>
                <div className="mt-1 h-28 w-44 overflow-hidden rounded-lg">
                  <div className="size-full scale-110 bg-[linear-gradient(140deg,#f9c58d,#e8566c)] blur-[3px]" />
                </div>
                <p className="mt-1 text-xs text-ink-soft">IMG-WA0042.jpg · 87 KB</p>
              </Bubble>
              <Bubble side="right" time="21.31" delay={500}>
                Om, ada yang lebih jelas? Ini buram banget 😅
              </Bubble>
              <Bubble from="Dimas" side="left" time="22.15" delay={700}>
                Nanti ya, memori HP-ku penuh
              </Bubble>
              <Reveal delay={900} className="py-1 text-center">
                <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-ink-soft">
                  3 bulan kemudian
                </span>
              </Reveal>
              <Bubble side="right" time="19.02 ✓✓" delay={1100}>
                Ada yang masih simpan foto pas akad? 🥲
              </Bubble>
              <Reveal delay={1500} className="text-center font-hand text-xl text-ink-soft">
                (tidak ada yang membalas)
              </Reveal>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    icon: QrCode,
    title: "Tempel QR di meja",
    desc: "Buat event dalam hitungan menit, unduh poster QR siap cetak, taruh di meja tamu dan pintu masuk.",
    visual: <QrVisual />,
  },
  {
    n: "02",
    icon: Smartphone,
    title: "Tamu jepret & kirim",
    desc: "Scan pakai kamera HP, pilih foto, kirim. Foto dikompres di HP supaya hemat kuota dan cepat terkirim.",
    visual: <UploadVisual />,
  },
  {
    n: "03",
    icon: MonitorPlay,
    title: "Tampil di layar, tersimpan di album",
    desc: "Foto baru langsung masuk slideshow acara. Setelah acara, semuanya sudah rapi di satu album.",
    visual: <ScreenVisual />,
  },
];

function HowItWorks() {
  return (
    <section id="cara-kerja" className="relative scroll-mt-16 overflow-hidden bg-ink py-24 text-paper lg:py-32">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-coral/20 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="max-w-2xl">
          <p className="font-hand text-3xl text-marigold">Gampang banget</p>
          <h2 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Tiga langkah. Tanpa ribet.
          </h2>
          <p className="mt-4 text-lg text-paper/70">
            Kalau tamu bisa kirim foto di WhatsApp, mereka pasti bisa pakai Galeri Tamu.
          </p>
        </Reveal>

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.n}>
                <Reveal
                  delay={i * 150}
                  className="group h-full rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.07]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-5xl font-semibold text-marigold italic">{s.n}</span>
                    <span className="grid size-11 place-items-center rounded-full bg-white/10 transition-transform group-hover:rotate-12">
                      <Icon className="size-5" />
                    </span>
                  </div>
                  <div className="my-8 grid min-h-52 place-items-center">{s.visual}</div>
                  <h3 className="text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-paper/70">{s.desc}</p>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function DemoSection() {
  return (
    <section id="demo" className="scroll-mt-16 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-12 max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-coral/10 px-3 py-1 text-sm font-bold text-coral">
            <Zap className="size-4" /> Demo interaktif
          </p>
          <h2 className="mt-4 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Coba sendiri, langsung di sini.
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Klik, pilih, dan rasakan bagaimana Galeri Tamu bekerja di hari acara Anda.
          </p>
        </Reveal>
        <Reveal delay={100}>
          <Playground />
        </Reveal>
      </div>
    </section>
  );
}

const PERSONAS = [
  {
    icon: Smartphone,
    who: "Untuk tamu",
    sub: "dari keponakan sampai eyang",
    text: "Scan, pilih foto, kirim. Tanpa instal, tanpa akun, tombol besar dan jelas. Lancar di HP Android harga terjangkau.",
    tone: "bg-coral/10",
    iconTone: "bg-coral",
  },
  {
    icon: Heart,
    who: "Untuk tuan rumah",
    sub: "pengantin, panitia, orang tua",
    text: "Pantau dan saring foto dari HP, tutup upload kapan saja, lalu unduh semuanya setelah acara.",
    tone: "bg-lagoon/10",
    iconTone: "bg-lagoon",
  },
  {
    icon: MonitorPlay,
    who: "Untuk operator layar",
    sub: "WO, MC, atau siapa pun",
    text: "Cukup buka satu link di laptop yang tersambung ke proyektor. Foto baru tampil sendiri, tidak perlu diatur.",
    tone: "bg-marigold/20",
    iconTone: "bg-[#c97a0c]",
  },
];

const PERKS = [
  { icon: Zap, text: "Tanpa instal aplikasi" },
  { icon: Lock, text: "Tanpa daftar akun untuk tamu" },
  { icon: Camera, text: "Kualitas lebih baik dari grup WA" },
  { icon: SignalLow, text: "Tahan sinyal lemah" },
  { icon: ShieldCheck, text: "Foto disaring sebelum tampil" },
  { icon: QrCode, text: "Bayar sekali pakai QRIS" },
];

function ForEveryone() {
  return (
    <section className="bg-paper-deep/60 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Ramah untuk semua,{" "}
            <span className="relative italic">
              dari keponakan sampai eyang.
              <svg aria-hidden viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-marigold">
                <path d="M2 9c60-7 140-9 296-3" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
              </svg>
            </span>
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {PERSONAS.map((p, i) => {
            const Icon = p.icon;
            return (
              <Reveal
                key={p.who}
                delay={i * 120}
                className={cn(
                  "rounded-[2rem] p-7 transition-transform duration-300 hover:-translate-y-1.5 hover:-rotate-1",
                  p.tone,
                )}
              >
                <span className={cn("grid size-12 place-items-center rounded-2xl text-white", p.iconTone)}>
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-6 text-2xl font-semibold">{p.who}</h3>
                <p className="font-hand text-xl text-ink-soft">{p.sub}</p>
                <p className="mt-3 text-lg leading-relaxed text-ink-soft">{p.text}</p>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={200}>
          <ul className="mt-12 flex flex-wrap justify-center gap-3">
            {PERKS.map((p) => {
              const Icon = p.icon;
              return (
                <li
                  key={p.text}
                  className="flex items-center gap-2 rounded-full border border-ink/10 bg-white px-4 py-2.5 font-semibold shadow-sm"
                >
                  <Icon className="size-4 text-coral" />
                  {p.text}
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function Pricing() {
  const basic = PLANS.basic;
  const perPhoto = Math.ceil(basic.priceIdr / basic.photoLimit);
  return (
    <section id="harga" className="scroll-mt-16 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-hand text-3xl text-coral">Harga jujur</p>
          <h2 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Bayar sekali per acara. Selesai.
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Tanpa langganan, tanpa biaya tersembunyi. Paket {basic.name} cuma sekitar{" "}
            <strong className="text-ink">{formatRupiah(perPhoto)} per foto</strong>.
          </p>
        </Reveal>

        <div className="mt-14 grid items-start gap-6 md:grid-cols-3">
          {PLAN_IDS.map((id, i) => {
            const plan = PLANS[id];
            const featured = id === "basic";
            return (
              <Reveal key={id} delay={i * 120}>
                <div
                  className={cn(
                    "relative rounded-[2rem] border-2 p-7 transition-transform duration-300 hover:-translate-y-1",
                    featured
                      ? "border-ink bg-ink text-paper shadow-[8px_8px_0_0_var(--color-coral)] md:-mt-4"
                      : "border-ink/10 bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block rounded-full px-3 py-1 text-xs font-bold",
                      featured ? "bg-marigold text-ink" : "bg-ink/5 text-ink-soft",
                    )}
                  >
                    {PLAN_NOTES[id].tag}
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{plan.name}</h3>
                  <p className="mt-1 font-display text-5xl font-semibold tracking-tight">
                    {plan.priceIdr === 0 ? "Rp 0" : formatRupiah(plan.priceIdr)}
                  </p>
                  <p className={cn("mt-1 text-sm", featured ? "text-paper/60" : "text-ink-soft")}>
                    {plan.priceIdr === 0 ? "gratis, tanpa kartu kredit" : "sekali bayar per event"}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {planFeatures(id).map((f) => (
                      <li
                        key={f.text}
                        className={cn(
                          "flex items-start gap-2.5",
                          !f.on && (featured ? "text-paper/40" : "text-ink/35"),
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
                            f.on ? "bg-lagoon text-white" : featured ? "bg-white/10" : "bg-ink/5",
                          )}
                        >
                          {f.on ? <Check className="size-3" strokeWidth={3.5} /> : null}
                        </span>
                        <span className={cn(!f.on && "line-through")}>{f.text}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/events"
                    className={cn(
                      "mt-8 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition-all hover:-translate-y-0.5",
                      featured ? "bg-coral text-white hover:bg-coral/90" : "bg-ink text-paper hover:bg-ink/85",
                    )}
                  >
                    {PLAN_NOTES[id].cta}
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mt-8 text-center text-sm text-ink-soft">
          Bisa mulai gratis lalu naik paket kapan saja, cukup bayar selisihnya. Bayar lewat QRIS,
          GoPay, ShopeePay, atau transfer bank.
        </p>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="tanya" className="scroll-mt-16 bg-paper-deep/60 py-24 lg:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal>
          <h2 className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Yang sering ditanyakan
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            Masih ragu? Wajar. Ini jawaban untuk pertanyaan yang paling sering muncul.
          </p>
        </Reveal>
        <div className="space-y-3">
          {FAQ.map((f, i) => (
            <Reveal key={f.q} delay={i * 60}>
              <details className="group rounded-2xl border-2 border-ink/10 bg-white px-5 py-4 transition-colors open:border-ink">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FLOATING: { scene: SceneId; caption: string; className: string; delay: string }[] = [
  { scene: "pelaminan", caption: "sah!", className: "top-10 left-[4%] w-24 -rotate-12 sm:w-36", delay: "0s" },
  { scene: "geng", caption: "reuni", className: "bottom-8 left-[10%] hidden w-32 rotate-6 md:block", delay: "1.2s" },
  { scene: "kue", caption: "hore!", className: "top-12 right-[5%] w-24 rotate-12 sm:w-36", delay: "0.6s" },
  { scene: "toga", caption: "lulus", className: "right-[12%] bottom-10 hidden w-32 -rotate-6 md:block", delay: "1.8s" },
];

function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-night py-28 text-paper lg:py-36">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgb(232_86_108/0.35),transparent_60%)]" />
      {FLOATING.map((f) => (
        <div key={f.scene} aria-hidden className={cn("absolute opacity-80", f.className)}>
          <div className="animate-float" style={{ animationDelay: f.delay }}>
            <Polaroid scene={f.scene} caption={f.caption} className="text-xl" />
          </div>
        </div>
      ))}
      <Reveal className="relative mx-auto max-w-3xl px-4 pt-16 text-center sm:px-6 sm:pt-0">
        <h2 className="font-display text-[clamp(2.4rem,6vw,4.2rem)] leading-[1.05] font-semibold tracking-tight">
          Acara Anda layak diingat dari <span className="text-marigold italic">semua sudut.</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg text-paper/70">
          Buat event sekarang, gratis. Cetak QR-nya, lalu biarkan tamu yang mengisi album Anda.
        </p>
        <Link
          href="/events"
          className="group mt-10 inline-flex items-center gap-2 rounded-full bg-coral px-8 py-4 text-lg font-semibold text-white shadow-[0_6px_0_0_var(--color-marigold)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_0_0_var(--color-marigold)] active:translate-y-1 active:shadow-none"
        >
          Buat event gratis
          <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
        </Link>
        <p className="mt-4 text-sm text-paper/50">Tanpa kartu kredit. Naik paket hanya kalau perlu.</p>
      </Reveal>
    </section>
  );
}
