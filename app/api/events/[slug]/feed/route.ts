import { NextResponse } from "next/server";
import { getPublicEventBySlug } from "@/lib/events";
import { listFeedPhotos } from "@/lib/photos";
import { getPlan } from "@/lib/plans";
import { normalizeSlideshowSettings, type FeedResponse } from "@/lib/slideshow";
import { isValidSlug } from "@/lib/slug";
import type { ApiError } from "@/lib/upload-rules";
import { feedCursorSchema } from "@/lib/validation";

// GET /api/events/[slug]/feed?after=<cursor>
// Foto approved setelah cursor (approved_at + id), maks 50, untuk live slideshow. Tanpa login.
// Layar acara polling tiap 4 detik; respons di-cache CDN 2 detik sehingga beberapa layar
// (dan request berulang) untuk cursor yang sama tidak masing-masing menyentuh database.

function error(status: number, code: string, message: string) {
  return NextResponse.json<ApiError>(
    { error: code, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request, ctx: RouteContext<"/api/events/[slug]/feed">) {
  const { slug } = await ctx.params;
  if (!isValidSlug(slug)) return error(404, "not_found", "Acara tidak ditemukan.");

  const rawAfter = new URL(request.url).searchParams.get("after");
  const cursor = feedCursorSchema.safeParse(rawAfter);
  if (!cursor.success) return error(400, "invalid_cursor", "Permintaan tidak valid.");

  const event = await getPublicEventBySlug(slug);
  if (!event) return error(404, "not_found", "Acara tidak ditemukan.");

  const page = await listFeedPhotos(event.id, cursor.data);
  const settings = normalizeSlideshowSettings(event.slideshowSettings);
  const body: FeedResponse = {
    items: page.items,
    // Tidak ada foto baru: cursor tetap.
    cursor: page.lastCursor ?? (cursor.data ? rawAfter : null),
    hasMore: page.hasMore,
    hiddenIds: page.hiddenIds,
    // Ikut tiap respons: perubahan pengaturan / naik paket (watermark hilang) berlaku tanpa reload.
    settings: {
      intervalSeconds: settings.intervalSeconds,
      showGuestName: settings.showGuestName,
      watermark: getPlan(event.plan).watermark,
    },
  };
  return NextResponse.json(body, {
    headers: { "Cache-Control": "public, max-age=2, s-maxage=2" },
  });
}
