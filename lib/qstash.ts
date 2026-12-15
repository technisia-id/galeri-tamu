import "server-only";
import { Client, Receiver } from "@upstash/qstash";

// Job latar lewat Upstash QStash. Lokal: set QSTASH_DEV=true agar SDK menjalankan
// QStash dev server sendiri (tanpa token). Jangan pernah set QSTASH_DEV di Vercel.

export const PROCESS_IMAGE_PATH = "/api/jobs/process-image";
export const PROCESS_IMAGE_RETRIES = 3;
export const DELETE_PHOTO_PATH = "/api/jobs/delete-photo";

const isProduction = process.env.VERCEL_ENV === "production";

/**
 * Origin publik yang bisa dijangkau QStash. Dipakai untuk URL tujuan publish dan
 * untuk verifikasi signature (URL yang ditandatangani harus sama persis).
 *   1. QSTASH_JOB_BASE_URL   — override manual (mis. URL tunnel ngrok/cloudflared saat lokal)
 *   2. production            — domain produksi project
 *   3. preview Vercel        — URL deployment itu sendiri (job preview tidak lari ke produksi)
 *   4. NEXT_PUBLIC_APP_URL / localhost
 */
export function jobBaseUrl(): string {
  const explicit = process.env.QSTASH_JOB_BASE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  if (isProduction && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

let client: Client | undefined;

function getClient(): Client {
  // Tanpa token, Client membaca QSTASH_TOKEN dan QSTASH_URL dari env.
  client ??= new Client({ devMode: isProduction ? false : undefined });
  return client;
}

/**
 * Deployment preview Vercel biasanya diproteksi; header ini (diteruskan QStash ke
 * endpoint) melewati Deployment Protection. VERCEL_AUTOMATION_BYPASS_SECRET tersedia
 * otomatis jika "Protection Bypass for Automation" diaktifkan di project.
 */
function bypassHeaders(): Record<string, string> | undefined {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  return bypass ? { "x-vercel-protection-bypass": bypass } : undefined;
}

export async function publishProcessImage(photoId: string): Promise<void> {
  await getClient().publishJSON({
    url: `${jobBaseUrl()}${PROCESS_IMAGE_PATH}`,
    body: { photoId },
    retries: PROCESS_IMAGE_RETRIES,
    // complete yang terpanggil dua kali (retry klien) tidak membuat dua job.
    deduplicationId: `process-image-${photoId}`,
    timeout: "60s",
    headers: bypassHeaders(),
  });
}

export type DeletePhotoJob = { eventId: string; photoId: string; keys: string[] };

/**
 * Hapus objek R2 satu foto (original/display/thumb). Baris DB sudah dihapus lebih dulu,
 * jadi key ikut dikirim di body. Dipakai juga oleh cron kedaluwarsa (Sprint 6).
 */
export async function publishDeletePhoto(job: DeletePhotoJob): Promise<void> {
  await getClient().publishJSON({
    url: `${jobBaseUrl()}${DELETE_PHOTO_PATH}`,
    body: job,
    retries: 5,
    deduplicationId: `delete-photo-${job.photoId}`,
    timeout: "30s",
    headers: bypassHeaders(),
  });
}

let receiver: Receiver | undefined;

/**
 * Verifikasi signature QStash. Mengembalikan body mentah jika valid, null jika tidak.
 * URL dicek terhadap jobBaseUrl() + path, bukan request.url (beda di balik proxy).
 */
export async function verifyQStashRequest(request: Request, path: string): Promise<string | null> {
  receiver ??= new Receiver({
    currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
    devMode: isProduction ? false : undefined,
  });
  const signature = request.headers.get("upstash-signature");
  if (!signature) return null;
  const body = await request.text();
  try {
    await receiver.verify({ signature, body, url: `${jobBaseUrl()}${path}` });
    return body;
  } catch (error) {
    console.warn("[qstash] signature tidak valid", error instanceof Error ? error.message : error);
    return null;
  }
}
