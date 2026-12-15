"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { isUniqueViolation } from "@/lib/db-errors";
import { findSlugsLike, getOwnedEvent, isSlugTaken } from "@/lib/events";
import { computeStorageExpiresAt, DEFAULT_PLAN, getPlan } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { pickUniqueSlug, slugBaseFromName } from "@/lib/slug";
import { eventIdSchema, eventInputSchema } from "@/lib/validation";

type Field = "name" | "eventDate" | "slug";

export type EventFormState = {
  error?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Diisi saat `deferRedirect=true` (klien lanjut mengunggah/menghapus banner sebelum navigasi). */
  savedEventId?: string;
};

const SLUG_TAKEN = "Slug sudah dipakai event lain. Coba yang lain.";

function parseForm(formData: FormData) {
  const parsed = eventInputSchema.safeParse({
    name: formData.get("name"),
    eventDate: formData.get("eventDate"),
    slug: formData.get("slug") ?? "",
    slugTouched: formData.get("slugTouched"),
  });
  if (parsed.success) return { data: parsed.data } as const;

  const fieldErrors: Partial<Record<Field, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if ((key === "name" || key === "eventDate" || key === "slug") && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return { state: { fieldErrors } satisfies EventFormState } as const;
}

export async function createEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const user = await requireUser();
  const parsed = parseForm(formData);
  if (!parsed.data) return parsed.state;
  const input = parsed.data;

  let slug: string;
  if (input.slugTouched) {
    if (await isSlugTaken(input.slug)) return { fieldErrors: { slug: SLUG_TAKEN } };
    slug = input.slug;
  } else {
    const base = slugBaseFromName(input.name);
    slug = pickUniqueSlug(base, await findSlugsLike(base));
  }

  const plan = getPlan(DEFAULT_PLAN);
  let eventId: string;
  try {
    const [row] = await getDb()
      .insert(events)
      .values({
        ownerId: user.id,
        name: input.name,
        slug,
        eventDate: input.eventDate,
        plan: plan.id,
        photoLimit: plan.photoLimit,
        storageExpiresAt: computeStorageExpiresAt(plan.id, input.eventDate),
      })
      .returning({ id: events.id });
    eventId = row.id;
  } catch (err) {
    // Dua organizer memakai slug yang sama di saat bersamaan.
    if (isUniqueViolation(err)) return { fieldErrors: { slug: SLUG_TAKEN } };
    throw err;
  }

  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  if (formData.get("deferRedirect") === "true") {
    return { savedEventId: eventId };
  }
  redirect(`/events/${eventId}`);
}

export async function updateEvent(
  rawEventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const user = await requireUser();
  const idResult = eventIdSchema.safeParse(rawEventId);
  if (!idResult.success) return { error: "Event tidak ditemukan." };

  const event = await getOwnedEvent(user.id, idResult.data);
  if (!event) return { error: "Event tidak ditemukan." };

  // Di form edit slug selalu dianggap diketik manual (ditampilkan apa adanya).
  formData.set("slugTouched", "true");
  const parsed = parseForm(formData);
  if (!parsed.data) return parsed.state;
  const input = parsed.data;

  if (input.slug !== event.slug && (await isSlugTaken(input.slug, event.id))) {
    return { fieldErrors: { slug: SLUG_TAKEN } };
  }

  try {
    await getDb()
      .update(events)
      .set({
        name: input.name,
        slug: input.slug,
        eventDate: input.eventDate,
        storageExpiresAt:
          input.eventDate === event.eventDate
            ? event.storageExpiresAt
            : computeStorageExpiresAt(event.plan, input.eventDate),
      })
      .where(eq(events.id, event.id));
  } catch (err) {
    if (isUniqueViolation(err)) return { fieldErrors: { slug: SLUG_TAKEN } };
    throw err;
  }

  revalidatePath("/events");
  revalidatePath(`/events/${event.id}`);
  revalidatePath(`/events/${event.id}/edit`);
  revalidatePath(`/e/${event.slug}`, "layout");
  if (input.slug !== event.slug) {
    revalidatePath(`/e/${input.slug}`, "layout");
  }
  if (formData.get("deferRedirect") === "true") {
    return { savedEventId: event.id };
  }
  redirect(`/events/${event.id}`);
}
