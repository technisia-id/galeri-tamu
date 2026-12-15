import { NextResponse } from "next/server";
import { isPhotoObjectKey } from "@/lib/gallery";
import { DELETE_PHOTO_PATH, verifyQStashRequest } from "@/lib/qstash";
import { deleteObject } from "@/lib/r2";
import { deletePhotoJobSchema } from "@/lib/validation";

// Dipanggil QStash: menghapus objek R2 SATU foto (original/display/thumb) setelah
// barisnya dihapus organizer. Idempoten: menghapus key yang sudah tidak ada tetap sukses.
export const maxDuration = 30;

export async function POST(request: Request) {
  const rawBody = await verifyQStashRequest(request, DELETE_PHOTO_PATH);
  if (rawBody === null) return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = null;
  }
  const parsed = deletePhotoJobSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ skipped: "invalid_payload" });
  const { eventId, photoId, keys } = parsed.data;

  // Pertahanan berlapis: hanya key milik foto ini yang boleh dihapus.
  const allowed = keys.filter((key) => isPhotoObjectKey(key, eventId, photoId));
  if (allowed.length !== keys.length) {
    console.warn("[delete-photo] key di luar foto diabaikan", { photoId, keys });
  }

  try {
    await Promise.all(allowed.map((key) => deleteObject(key)));
  } catch (error) {
    console.error("[delete-photo] gagal", { photoId, error });
    // Non-2xx: QStash mengulang dengan backoff.
    return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }
  return NextResponse.json({ deleted: allowed.length });
}
