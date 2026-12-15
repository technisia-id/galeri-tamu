import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, Images, MonitorPlay, Plus, QrCode, Sparkles } from "lucide-react";
import { DateTile, EventCoverBackdrop } from "@/components/dashboard/brand";
import { buttonVariants } from "@/components/ui/button";
import { listEventsForOwner } from "@/lib/events";
import { formatEventDate } from "@/lib/format";
import { countQuotaPhotosByEvent } from "@/lib/photos";
import { getPlan } from "@/lib/plans";
import { summarizeQuota } from "@/lib/quota";
import { publicObjectUrl } from "@/lib/r2";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Event saya" };

export default function EventsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-coral uppercase">Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Event saya</h1>
          <p className="mt-1 text-sm text-ink-soft">Kelola acara, pantau foto tamu, dan siapkan slideshow.</p>
        </div>
        <Link href="/events/new" className={buttonVariants({ size: "lg", className: "h-11 rounded-full px-5" })}>
          <Plus aria-hidden />
          Buat event
        </Link>
      </div>
      <Suspense fallback={<EventListSkeleton />}>
        <EventList />
      </Suspense>
    </div>
  );
}

async function EventList() {
  const user = await requireUser();
  const rows = await listEventsForOwner(user.id);
  if (rows.length === 0) return <EmptyState />;

  const photoCounts = await countQuotaPhotosByEvent(rows.map((e) => e.id));
  let totalPhotos = 0;
  for (const count of photoCounts.values()) totalPhotos += count;
  const openCount = rows.filter((e) => e.uploadOpen).length;

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-3 gap-3">
        <Stat label="Event" value={rows.length} />
        <Stat label="Foto terkumpul" value={totalPhotos} />
        <Stat label="Upload dibuka" value={openCount} />
      </dl>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((event) => {
          const quota = summarizeQuota({
            photoCount: photoCounts.get(event.id) ?? 0,
            photoLimit: event.photoLimit,
          });
          const coverUrl = event.coverKey ? publicObjectUrl(event.coverKey) : null;
          return (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-ink/10 transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-ink)] hover:ring-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className={cn("relative", coverUrl ? "h-36" : "h-28")}>
                  <EventCoverBackdrop eventId={event.id} coverUrl={coverUrl} />
                  <DateTile date={event.eventDate} className="absolute -bottom-5 left-4 z-10" />
                  <span className="absolute top-3 right-3 z-10 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-ink shadow-xs backdrop-blur-xs">
                    {getPlan(event.plan).name}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-3 px-4 pt-8 pb-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold">{event.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                      <CalendarDays className="size-3.5" aria-hidden />
                      {formatEventDate(event.eventDate)}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {quota.used.toLocaleString("id-ID")}{" "}
                        <span className="font-normal text-ink-soft">/ {quota.limit.toLocaleString("id-ID")} foto</span>
                      </span>
                      <StatusPill open={event.uploadOpen} />
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
                      <div
                        className={cn(
                          "h-full rounded-full bg-lagoon",
                          quota.level === "warning" && "bg-marigold",
                          quota.level === "full" && "bg-destructive",
                        )}
                        style={{ width: `${Math.round(quota.ratio * 100)}%` }}
                      />
                    </div>
                    {quota.level !== "ok" && (
                      <p className={cn("text-xs font-semibold", quota.level === "full" ? "text-destructive" : "text-[#a8650a]")}>
                        {quota.level === "full" ? "Kuota penuh" : "Kuota hampir penuh"}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/events/new"
            className="flex h-full min-h-56 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 p-6 text-center text-ink-soft transition-colors hover:border-coral hover:bg-coral/5 hover:text-coral"
          >
            <span className="grid size-11 place-items-center rounded-full bg-paper-deep">
              <Plus className="size-5" aria-hidden />
            </span>
            <span className="font-semibold">Buat event baru</span>
          </Link>
        </li>
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-card px-4 py-3 ring-1 ring-ink/10">
      <dt className="text-xs font-medium text-ink-soft">{label}</dt>
      <dd className="font-display text-2xl font-semibold sm:text-3xl">{value.toLocaleString("id-ID")}</dd>
    </div>
  );
}

function StatusPill({ open }: { open: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
        open ? "bg-lagoon/10 text-lagoon" : "bg-ink/5 text-ink-soft",
      )}
    >
      <span className={cn("size-1.5 rounded-full", open ? "bg-lagoon" : "bg-ink-soft")} aria-hidden />
      {open ? "Upload dibuka" : "Upload ditutup"}
    </span>
  );
}

const STEPS = [
  { icon: Sparkles, title: "Buat event", text: "Isi nama dan tanggal acara, link tamu dibuat otomatis." },
  { icon: QrCode, title: "Cetak QR", text: "Taruh QR di meja tamu dan pintu masuk." },
  { icon: MonitorPlay, title: "Putar slideshow", text: "Foto tamu tampil langsung di layar acara." },
] as const;

function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-card px-6 py-10 ring-1 ring-ink/10 sm:px-10 sm:py-14">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-marigold/25 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-coral/15 blur-2xl" />
      <div className="relative flex flex-col items-center text-center">
        <span className="grid size-14 rotate-6 place-items-center rounded-2xl bg-coral text-white shadow-[3px_3px_0_0_var(--color-ink)]">
          <Images className="size-7" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight">Belum ada event</h2>
        <p className="mt-1 max-w-md text-sm text-ink-soft">
          Buat event pertama Anda, bagikan QR ke tamu, dan semua foto terkumpul di satu album.
        </p>
        <ol className="mt-8 grid w-full max-w-3xl gap-3 text-left sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-3 rounded-2xl bg-paper p-4 ring-1 ring-ink/5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-paper">
                <Icon className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  {i + 1}. {title}
                </span>
                <span className="block text-xs text-ink-soft">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <Link
          href="/events/new"
          className={buttonVariants({ size: "lg", className: "mt-8 h-11 rounded-full px-6" })}
        >
          Buat event pertama
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function EventListSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat event">
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[74px] animate-pulse rounded-2xl bg-paper-deep" />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-2xl bg-paper-deep" />
        ))}
      </div>
    </div>
  );
}
