import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type UploadContentType } from "./upload-rules";

// Cloudflare R2 lewat API S3. Upload foto tidak pernah lewat server Next.js:
// klien PUT langsung ke presigned URL. Server hanya membaca original saat job
// proses gambar (QStash) dan menulis versi display/thumb.

export type PhotoVariant = "original" | "display" | "thumb";

const EXTENSION: Record<UploadContentType, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
};

/**
 * Key R2: events/{eventId}/{original|display|thumb}/{photoId}.webp
 * Display dan thumb selalu webp. Original memakai ekstensi sesuai format aslinya
 * (jpeg dari browser yang tidak bisa encode webp) supaya file unduhan tidak salah label.
 */
export function photoKey(
  eventId: string,
  variant: PhotoVariant,
  photoId: string,
  contentType: UploadContentType = "image/webp",
): string {
  const ext = variant === "original" ? EXTENSION[contentType] : "webp";
  return `events/${eventId}/${variant}/${photoId}.${ext}`;
}

/** Key R2 banner acara: events/{eventId}/cover/{coverId}.{webp|jpg}. */
export function coverKey(
  eventId: string,
  coverId: string,
  contentType: UploadContentType = "image/webp",
): string {
  return `events/${eventId}/cover/${coverId}.${EXTENSION[contentType]}`;
}

/** Key R2 feed demo publik: demo/{display|thumb}/{postId}.webp. */
export function demoPhotoKey(variant: "display" | "thumb", postId: string): string {
  return `demo/${variant}/${postId}.webp`;
}

/** True jika env R2 dasar sudah diisi (dipakai untuk pesan ramah sebelum presign). */
export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET,
  );
}

export const PRESIGN_PUT_TTL_SECONDS = 10 * 60;

let client: S3Client | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum di-set`);
  return value;
}

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${requireEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
        secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
      },
    });
  }
  return client;
}

function bucket(): string {
  return requireEnv("R2_BUCKET");
}

/**
 * Presigned PUT. Content-Type dan Content-Length ikut ditandatangani, jadi klien
 * wajib mengirim header yang sama (ukuran dan jenis file tidak bisa diganti).
 */
export async function presignPut(key: string, contentType: string, contentLength: number): Promise<string> {
  return getSignedUrl(
    getClient(),
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    }),
    { expiresIn: PRESIGN_PUT_TTL_SECONDS, signableHeaders: new Set(["content-type", "content-length"]) },
  );
}

/** Ukuran objek dalam byte, atau null jika objek belum ada. */
export async function headObjectSize(key: string): Promise<number | null> {
  try {
    const res = await getClient().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
    return res.ContentLength ?? 0;
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

export async function getObjectBytes(key: string): Promise<Uint8Array> {
  const res = await getClient().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if (!res.Body) throw new Error(`Objek R2 kosong: ${key}`);
  return res.Body.transformToByteArray();
}

export type StreamedObject = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  contentLength: number | undefined;
  etag: string | undefined;
};

/** Baca objek R2 sebagai Web ReadableStream untuk proxy `/api/r2`, atau null jika tidak ditemukan. */
export async function getObjectStream(key: string): Promise<StreamedObject | null> {
  try {
    const res = await getClient().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
    if (!res.Body) return null;
    return {
      body: res.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: res.ContentType ?? (key.endsWith(".jpg") ? "image/jpeg" : "image/webp"),
      contentLength: res.ContentLength,
      etag: res.ETag,
    };
  } catch (error) {
    if (error instanceof NoSuchKey || error instanceof NotFound) return null;
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw error;
  }
}

export async function putObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
      // Key berisi photoId (ULID) dan isinya tidak pernah diganti: aman di-cache lama di CDN.
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

/** Hapus satu objek. Idempoten: R2 mengembalikan sukses juga untuk key yang sudah tidak ada. */
export async function deleteObject(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

/** URL publik (custom domain / r2.dev) agar browser memuat gambar lewat CDN, bukan lewat server. */
export function publicObjectUrl(key: string): string | null {
  const base = process.env.R2_PUBLIC_URL;
  if (!base) return null;
  return `${base.replace(/\/+$/, "")}/${key}`;
}
