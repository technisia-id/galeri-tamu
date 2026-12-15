import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookImage,
  Clock,
  Crown,
  EyeOff,
  Hourglass,
  Images,
  MonitorPlay,
  Pencil,
  Settings2,
  Share2,
} from "lucide-react";
import { LinkField } from "@/components/dashboard/link-field";
import { EventHeroCover } from "@/components/event-hero-cover";
import { EventQr } from "@/components/event-qr";
import { EventSettings } from "@/components/event-settings";
import { QuotaMeter } from "@/components/quota-meter";
import { buttonVariants } from "@/components/ui/button";
import { getOwnedEvent } from "@/lib/events";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { countPhotosByStatus, countQuotaPhotos } from "@/lib/photos";
import { getPlan } from "@/lib/plans";
import { summarizeQuota } from "@/lib/quota";
import { publicObjectUrl } from "@/lib/r2";
import { requireUser } from "@/lib/session";
import { normalizeSlideshowSettings } from "@/lib/slideshow";
import { getGuestEventUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { eventIdSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Detail event" };

export default function EventDetailPage({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EventDetail params={params} />
    </Suspense>
  );
}

async function EventDetail({ params }: Pick<PageProps<"/events/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser();
  const parsedId = eventIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const event = await getOwnedEvent(user.id, parsedId.data);
  if (!event) notFound();

  const [photoCount, statusCounts, guestUrl] = await Promise.all([
    countQuotaPhotos(event.id),
    countPhotosByStatus(event.id),
    getGuestEventUrl(event.slug),
  ]);
  const albumUrl = `${guestUrl}/album`;
  const liveUrl = `${guestUrl}/live`;
  const slideshow = normalizeSlideshowSettings(event.slideshowSettings);
  const plan = getPlan(event.plan);
  const quota = summarizeQuota({ photoCount, photoLimit: event.photoLimit });
  const photosHref = `/events/${event.id}/photos`;
  const coverUrl = event.coverKey ? publicObjectUrl(event.coverKey) : null;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/events" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Event saya
      </Link>

      {/* Hero */}
      <section className="overflow-hidden rounded-3xl bg-card ring-1 ring-ink/10">
        <EventHeroCover eventId={event.id} eventDate={event.eventDate} initialCoverUrl={coverUrl} />
        <div className="flex flex-col gap-5 px-5 pt-10 pb-6 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold tracking-tight break-words sm:text-4xl">{event.name}</h1>
            <p className="mt-1 text-sm text-ink-soft">{formatEventDate(event.eventDate)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill tone={event.uploadOpen ? "green" : "muted"} dot>
                {event.uploadOpen ? "Upload dibuka" : "Upload ditutup"}
              </Pill>
              <Pill tone="muted">Moderasi {event.moderationMode === "auto" ? "otomatis" : "manual"}</Pill>
              <Pill tone={plan.id === "free" ? "muted" : "gold"}>
                <Crown className="size-3" aria-hidden />
                Paket {plan.name}
              </Pill>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={photosHref} className={buttonVariants({ size: "lg", className: "h-11 rounded-full px-5" })}>
              <Images aria-hidden />
              Kelola foto
            </Link>
            <a
              href={liveUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 rounded-full px-5" })}
            >
              <MonitorPlay aria-hidden />
              Slideshow
            </a>
            <Link
              href={`/events/${event.id}/edit`}
              className={buttonVariants({ size: "lg", variant: "ghost", className: "h-11 rounded-full px-4" })}
            >
              <Pencil aria-hidden />
              Ubah
            </Link>
          </div>
        </div>
      </section>

      {/* Statistik */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Images} label="Tampil" value={statusCounts.approved} href={photosHref} tone="lagoon" />
        <StatTile
          icon={Hourglass}
          label="Menunggu"
          value={statusCounts.pending}
          href={`${photosHref}?tab=pending`}
          tone={statusCounts.pending > 0 ? "marigold" : "plain"}
        />
        <StatTile icon={EyeOff} label="Disembunyikan" value={statusCounts.hidden} href={`${photosHref}?tab=hidden`} tone="plain" />
        <StatTile
          icon={BookImage}
          label="Kuota terpakai"
          value={quota.used}
          suffix={`/ ${quota.limit.toLocaleString("id-ID")}`}
          tone={quota.level === "full" ? "coral" : quota.level === "warning" ? "marigold" : "plain"}
        />
      </dl>

      {statusCounts.pending > 0 && (
        <Link
          href={`${photosHref}?tab=pending`}
          className="flex items-center justify-between gap-3 rounded-2xl bg-marigold/20 px-5 py-4 ring-1 ring-marigold/60 transition-colors hover:bg-marigold/30"
        >
          <span className="flex items-center gap-3">
            <Hourglass className="size-5 shrink-0" aria-hidden />
            <span className="text-sm">
              <strong>{statusCounts.pending.toLocaleString("id-ID")} foto</strong> menunggu persetujuan Anda.
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold">
            Moderasi <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Panel icon={MonitorPlay} title="Slideshow" description="Tampilkan foto tamu langsung di proyektor atau TV. Foto baru muncul dalam beberapa detik.">
            <LinkField url={liveUrl} openLabel="Buka slideshow" />
            <details className="group mt-4 rounded-xl bg-paper px-4 py-3 text-sm ring-1 ring-ink/5">
              <summary className="cursor-pointer font-semibold marker:text-ink-soft">Panduan sambung ke proyektor / TV</summary>
              <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-ink-soft">
                <li>
                  Sambungkan laptop ke proyektor atau TV dengan kabel HDMI (atau adaptor HDMI untuk laptop
                  USB-C).
                </li>
                <li>
                  Atur tampilan layar: di Windows tekan <kbd>Windows</kbd> + <kbd>P</kbd> lalu pilih{" "}
                  <em>Duplicate</em> atau <em>Second screen only</em>; di Mac buka Pengaturan Sistem → Layar
                  lalu pilih cerminkan (mirror).
                </li>
                <li>
                  Buka link slideshow di Chrome atau Edge, lalu klik layar sekali (atau tekan <kbd>F</kbd>)
                  untuk layar penuh. Klik lagi untuk keluar.
                </li>
                <li>
                  Colokkan charger dan matikan mode tidur/screensaver laptop. Slideshow juga meminta layar
                  tetap menyala, tapi pengaturan hemat daya laptop bisa mengalahkannya.
                </li>
                <li>
                  Pastikan laptop tersambung internet (Wi-Fi venue atau hotspot HP). Jika sinyal putus,
                  slideshow tetap memutar foto yang sudah dimuat dan foto baru muncul lagi saat sinyal kembali.
                </li>
                <li>Smart TV / Android TV: link yang sama bisa dibuka langsung di browser TV tanpa laptop.</li>
                <li>
                  Coba dulu sebelum acara: kirim 1–2 foto dari HP lewat QR, pastikan muncul di layar dalam
                  ±10 detik.
                </li>
              </ol>
            </details>
          </Panel>

          <Panel icon={Settings2} title="Pengaturan" description="Tiap perubahan langsung tersimpan.">
            <EventSettings
              eventId={event.id}
              initial={{
                moderationMode: event.moderationMode,
                uploadOpen: event.uploadOpen,
                albumEnabled: event.albumEnabled,
                slideshowIntervalSeconds: slideshow.intervalSeconds,
                slideshowShowGuestName: slideshow.showGuestName,
              }}
            />
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel icon={Share2} title="Bagikan ke tamu" description="Cetak QR untuk meja tamu dan pintu masuk, atau kirim link-nya.">
            <div className="flex flex-col gap-5">
              <EventQr url={guestUrl} slug={event.slug} />
              <LinkField url={guestUrl} />
            </div>
          </Panel>

          <Panel
            icon={BookImage}
            title="Album untuk tamu"
            description={
              event.albumEnabled
                ? "Tamu bisa melihat dan mengunduh foto yang tampil."
                : "Album nonaktif. Aktifkan di Pengaturan agar link ini bisa dibuka tamu."
            }
          >
            <LinkField url={albumUrl} />
          </Panel>

          <Panel icon={Crown} title={`Paket ${plan.name}`}>
            <div className="flex flex-col gap-4">
              <QuotaMeter quota={quota} />
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="flex items-center gap-1.5 text-ink-soft">
                  <Clock className="size-3.5" aria-hidden />
                  Disimpan sampai
                </dt>
                <dd className="text-right font-medium">
                  {event.storageExpiresAt ? formatDateTime(event.storageExpiresAt) : "-"}
                </dd>
                <dt className="text-ink-soft">Watermark slideshow</dt>
                <dd className="text-right font-medium">{plan.watermark ? "Ya" : "Tidak"}</dd>
                <dt className="text-ink-soft">Unduh ZIP</dt>
                <dd className="text-right font-medium">{plan.zipDownload ? "Ya" : "Tidak"}</dd>
              </dl>
              <div className="flex flex-col gap-2">
                <Link
                  href={`/events/${event.id}/plan`}
                  className={buttonVariants({
                    variant: plan.id === "premium" ? "outline" : "default",
                    className: cn("h-10 rounded-full", plan.id !== "premium" && "bg-coral text-white hover:bg-coral/85"),
                  })}
                >
                  {plan.id === "premium" ? "Lihat paket" : "Naikkan paket"}
                </Link>
                <Link href="/payments" className={buttonVariants({ variant: "ghost", className: "h-10 rounded-full" })}>
                  Riwayat pembayaran
                </Link>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Images;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-card p-5 ring-1 ring-ink/10 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper-deep">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg leading-tight font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

const TILE_TONES = {
  plain: "bg-card ring-ink/10",
  lagoon: "bg-lagoon/10 ring-lagoon/25",
  marigold: "bg-marigold/20 ring-marigold/60",
  coral: "bg-coral/10 ring-coral/40",
} as const;

function StatTile({
  icon: Icon,
  label,
  value,
  suffix,
  href,
  tone,
}: {
  icon: typeof Images;
  label: string;
  value: number;
  suffix?: string;
  href?: string;
  tone: keyof typeof TILE_TONES;
}) {
  const body = (
    <>
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 font-display text-3xl font-semibold">
        {value.toLocaleString("id-ID")}
        {suffix && <span className="ml-1 font-jakarta text-sm font-medium text-ink-soft">{suffix}</span>}
      </dd>
    </>
  );
  const className = cn("block rounded-2xl px-4 py-3 ring-1", TILE_TONES[tone]);
  return href ? (
    <Link href={href} className={cn(className, "transition-transform hover:-translate-y-0.5")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

const PILL_TONES = {
  green: "bg-lagoon/10 text-lagoon",
  gold: "bg-marigold/25 text-[#7a4a06]",
  muted: "bg-ink/5 text-ink-soft",
} as const;

function Pill({ tone, dot, children }: { tone: keyof typeof PILL_TONES; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", PILL_TONES[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat event">
      <div className="h-4 w-24 animate-pulse rounded bg-paper-deep" />
      <div className="h-72 animate-pulse rounded-3xl bg-paper-deep" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-paper-deep" />
        ))}
      </div>
    </div>
  );
}
