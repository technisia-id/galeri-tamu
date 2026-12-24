import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { EventForm } from "@/components/event-form";
import { LoadingState } from "@/components/loading";
import { getOwnedEvent } from "@/lib/events";
import { publicObjectUrl } from "@/lib/r2";
import { requireUser } from "@/lib/session";
import { eventIdSchema } from "@/lib/validation";
import { updateEvent } from "../../actions";

export const metadata: Metadata = { title: "Ubah event" };

export default function EditEventPage({ params }: PageProps<"/events/[id]/edit">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<LoadingState label="Memuat event…" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: Pick<PageProps<"/events/[id]/edit">, "params">) {
  const { id } = await params;
  const user = await requireUser();
  const parsedId = eventIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const event = await getOwnedEvent(user.id, parsedId.data);
  if (!event) notFound();

  return (
    <>
      <div>
        <Link
          href={`/events/${event.id}`}
          className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{event.name}</span>
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Ubah event</h1>
      </div>
      <EventForm
        mode="edit"
        action={updateEvent.bind(null, event.id)}
        cancelHref={`/events/${event.id}`}
        defaultValues={{ name: event.name, eventDate: event.eventDate, slug: event.slug }}
        eventId={event.id}
        initialCoverUrl={event.coverKey ? publicObjectUrl(event.coverKey) : null}
      />
    </>
  );
}
