import { NextResponse } from "next/server";
import { renderVariants, UnsupportedImageError } from "@/lib/image";
import { finishPhotoProcessing, getPhotoForProcessing, recordProcessFailure } from "@/lib/photos";
import { PROCESS_IMAGE_PATH, PROCESS_IMAGE_RETRIES, verifyQStashRequest } from "@/lib/qstash";
import { getObjectBytes, photoKey, putObject } from "@/lib/r2";
import { processImageJobSchema } from "@/lib/validation";

// Dipanggil QStash: memproses SATU foto (display 1600px + thumb 400px webp).
//
// Runtime: Node.js. Dengan `cacheComponents: true`, Next.js 16 menolak ekspor
// `runtime` (termasuk 'nodejs'); route handler selalu memakai runtime default
// Node.js, yang dibutuhkan sharp. Jangan tambahkan `runtime = 'edge'`.
export const maxDuration = 60;

export async function POST(request: Request) {
  const rawBody = await verifyQStashRequest(request, PROCESS_IMAGE_PATH);
  if (rawBody === null) return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = null;
  }
  const parsed = processImageJobSchema.safeParse(payload);
  // Pesan bertanda tangan tapi isinya salah: mengulang tidak membantu, jadi 200.
  if (!parsed.success) return NextResponse.json({ skipped: "invalid_payload" });
  const { photoId } = parsed.data;

  const photo = await getPhotoForProcessing(photoId);
  if (!photo) return NextResponse.json({ skipped: "not_found" });
  // Idempoten: pengiriman ulang untuk foto yang sudah diproses diabaikan.
  if (photo.status !== "processing") return NextResponse.json({ skipped: photo.status });

  try {
    const original = await getObjectBytes(photo.originalKey);
    const rendered = await renderVariants(original);
    const displayKey = photoKey(photo.eventId, "display", photo.id);
    const thumbKey = photoKey(photo.eventId, "thumb", photo.id);
    await Promise.all([
      putObject(displayKey, rendered.display, "image/webp"),
      putObject(thumbKey, rendered.thumb, "image/webp"),
    ]);
    await finishPhotoProcessing(
      photo.id,
      { displayKey, thumbKey, width: rendered.width, height: rendered.height, sizeBytes: original.byteLength },
      photo.moderationMode,
    );
    return NextResponse.json({ status: photo.moderationMode === "auto" ? "approved" : "pending" });
  } catch (error) {
    const permanent = error instanceof UnsupportedImageError;
    // Pengiriman terakhir dari QStash (retry habis): tandai failed walau hitungan belum penuh.
    const retried = Number(request.headers.get("upstash-retried") ?? "0");
    const lastDelivery = retried >= PROCESS_IMAGE_RETRIES;
    const failure = await recordProcessFailure(photo.id, permanent || lastDelivery);
    console.error("[process-image] gagal", { photoId, attempts: failure?.attempts, permanent, error });

    if (!failure || failure.failed) {
      // Batas habis / file bukan gambar: hentikan retry QStash.
      return NextResponse.json({ status: "failed" });
    }
    // Lempar ke QStash (non-2xx) agar diulang dengan backoff.
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
