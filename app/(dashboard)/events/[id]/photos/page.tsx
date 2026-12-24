import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading";
import { PhotoManager } from "@/components/photo-manager";
import { getOwnedEvent } from "@/lib/events";
import { isOrganizerTab, type OrganizerTab } from "@/lib/gallery";
import { countPhotosByStatus, listOrganizerPhotos } from "@/lib/photos";
import { requireUser } from "@/lib/session";
import { eventIdSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Foto event" };

export default function EventPhotosPage({ params, searchParams }: PageProps<"/events/[id]/photos">) {
  return (
    <Suspense fallback={<LoadingState label="Memuat foto…" />}>
      <EventPhotos params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EventPhotos({ params, searchParams }: PageProps<"/events/[id]/photos">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const parsedId = eventIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const event = await getOwnedEvent(user.id, parsedId.data);
  if (!event) notFound();

  // Moderasi manual: buka langsung antrean "Menunggu" (alur utama organizer saat acara).
  const tab: OrganizerTab = isOrganizerTab(query.tab)
    ? query.tab
    : event.moderationMode === "manual"
      ? "pending"
      : "all";
  const [page, counts] = await Promise.all([
    listOrganizerPhotos(event.id, tab, null),
    countPhotosByStatus(event.id),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="min-w-0">
        <Link href={`/events/${event.id}`} className="text-sm text-muted-foreground hover:underline">
          ← {event.name}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Foto tamu</h1>
        <p className="text-sm text-muted-foreground">
          {event.moderationMode === "manual"
            ? "Moderasi manual: foto baru masuk tab Menunggu dan tampil setelah disetujui."
            : "Moderasi otomatis: foto baru langsung tampil. Sembunyikan foto yang tidak pantas."}
        </p>
      </div>
      {/* key: ganti tab = daftar, pilihan, dan cursor mulai dari awal. */}
      <PhotoManager key={tab} eventId={event.id} tab={tab} initialPage={page} initialCounts={counts} />
    </div>
  );
}
