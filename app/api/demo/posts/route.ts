import { NextResponse, type NextRequest } from "next/server";
import { ulid } from "ulid";
import { createDemoPost, listDemoPosts, pruneOldDemoPosts } from "@/lib/demo";
import { clientIp, getOrCreateGuestToken, readGuestToken } from "@/lib/guest";
import { renderVariants, UnsupportedImageError } from "@/lib/image";
import { checkImageSafety, checkTextSafety } from "@/lib/moderation";
import { demoPhotoKey, isR2Configured, putObject } from "@/lib/r2";
import { limitDemoUpload } from "@/lib/ratelimit";

export const maxDuration = 25;

const MAX_DEMO_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

function jsonError(status: number, code: string, message: string, extra?: Record<string, unknown>, headers?: HeadersInit) {
  return NextResponse.json({ error: code, message, ...extra }, { status, headers });
}

export async function GET(request: NextRequest) {
  const cursorRaw = request.nextUrl.searchParams.get("cursor");
  const cursor = cursorRaw && ULID_PATTERN.test(cursorRaw) ? cursorRaw : null;
  const guestToken = await readGuestToken();
  const page = await listDemoPosts({ cursor, guestToken });
  return NextResponse.json(page);
}

export async function POST(request: NextRequest) {
  if (!isR2Configured()) {
    return jsonError(503, "storage_unavailable", "Penyimpanan foto belum dikonfigurasi di server ini.");
  }

  const guestToken = await getOrCreateGuestToken();
  const limit = await limitDemoUpload(guestToken, clientIp(request));
  if (!limit.ok) {
    return jsonError(
      429,
      "rate_limited",
      "Terlalu banyak unggahan sekaligus. Tunggu sebentar ya.",
      undefined,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "invalid_request", "Format permintaan tidak valid.");
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return jsonError(400, "missing_file", "Pilih foto terlebih dahulu.");
  }
  if (file.size > MAX_DEMO_FILE_BYTES) {
    return jsonError(413, "file_too_large", "Ukuran foto maksimal 5 MB.");
  }
  if (file.type && !ALLOWED_MIME.has(file.type)) {
    return jsonError(400, "unsupported_type", "Format file harus berupa foto (JPG, PNG, atau WebP).");
  }

  const rawAuthor = typeof form.get("authorName") === "string" ? String(form.get("authorName")).trim() : "";
  const rawCaption = typeof form.get("caption") === "string" ? String(form.get("caption")).trim() : "";

  const authorName = (rawAuthor || "Tamu Anonim").slice(0, 60);
  const caption = rawCaption ? rawCaption.slice(0, 280) : null;

  // 1. Bot Penjaga Galeri — Layer 1: Filter teks (nama & caption).
  const authorCheck = checkTextSafety(authorName);
  if (!authorCheck.ok) {
    return jsonError(422, "moderation_rejected", authorCheck.message, { category: "text_author" });
  }
  const captionCheck = checkTextSafety(caption);
  if (!captionCheck.ok) {
    return jsonError(422, "moderation_rejected", captionCheck.message, { category: "text_caption" });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  // 2. Bot Penjaga Galeri — Layer 2 & 3: Pemeriksaan gambar (ML NSFW + opsional Vision AI).
  // Dilakukan SEBELUM menyimpan ke R2 atau database agar gambar tidak pantas tidak pernah tersimpan.
  const imageCheck = await checkImageSafety(bytes);
  if (!imageCheck.ok) {
    return jsonError(422, "moderation_rejected", imageCheck.message, {
      category: imageCheck.category,
    });
  }

  // 3. Optimalkan menjadi display + thumb WebP (sekaligus menghapus EXIF GPS/kamera).
  let rendered;
  try {
    rendered = await renderVariants(bytes);
  } catch (err) {
    if (err instanceof UnsupportedImageError) {
      return jsonError(400, "unsupported_image", "File bukan gambar yang valid atau rusak.");
    }
    throw err;
  }

  const postId = ulid();
  const displayKey = demoPhotoKey("display", postId);
  const thumbKey = demoPhotoKey("thumb", postId);

  await Promise.all([
    putObject(displayKey, rendered.display, "image/webp"),
    putObject(thumbKey, rendered.thumb, "image/webp"),
  ]);

  const post = await createDemoPost({
    id: postId,
    guestToken,
    authorName,
    caption,
    displayKey,
    thumbKey,
    width: rendered.width,
    height: rendered.height,
    moderation: imageCheck.meta,
  });

  // Jaga kapasitas R2 & DB tetap hemat: hapus foto terlama bila melebihi batas.
  await pruneOldDemoPosts().catch((err) => console.warn("[demo] gagal prune foto lama:", err));

  return NextResponse.json({ post }, { status: 201 });
}
