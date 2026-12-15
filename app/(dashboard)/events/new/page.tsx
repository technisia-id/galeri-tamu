import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EventForm } from "@/components/event-form";
import { createEvent } from "../actions";

export const metadata: Metadata = { title: "Buat event" };

export default function NewEventPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          Event saya
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Buat event baru</h1>
        <p className="mt-1 text-sm text-ink-soft">Cukup nama dan tanggal. Pengaturan lain bisa diubah nanti.</p>
      </div>
      <EventForm mode="create" action={createEvent} cancelHref="/events" />
    </div>
  );
}
