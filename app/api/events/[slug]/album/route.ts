import { NextResponse } from "next/server";
import { getPublicEventBySlug } from "@/lib/events";
import { listAlbumPhotos } from "@/lib/photos";
import { isValidSlug } from "@/lib/slug";
import type { ApiError } from "@/lib/upload-rules";
import { photoCursorSchema } from "@/lib/validation";

// GET /api/events/[slug]/album?cursor=<id foto terakhir>
// Halaman berikutnya album publik (hanya foto approved). Tanpa login.

function error(status: number, code: string, message: string) {
  return NextResponse.json<ApiError>({ error: code, message }, { status });
}

export async function GET(request: Request, ctx: RouteContext<"/api/events/[slug]/album">) {
  const { slug } = await ctx.params;
  if (!isValidSlug(slug)) return error(404, "not_found", "Acara tidak ditemukan.");

  const rawCursor = new URL(request.url).searchParams.get("cursor");
  const cursor = photoCursorSchema.safeParse(rawCursor);
  if (!cursor.success) return error(400, "invalid_cursor", "Permintaan tidak valid.");

  const event = await getPublicEventBySlug(slug);
  if (!event) return error(404, "not_found", "Acara tidak ditemukan.");
  if (!event.albumEnabled) return error(403, "album_disabled", "Album acara ini belum dibuka.");

  const page = await listAlbumPhotos(event.id, slug, cursor.data);
  // Jangan di-cache: foto yang disembunyikan organizer harus segera hilang dari album.
  return NextResponse.json(page, { headers: { "Cache-Control": "private, no-store" } });
}
