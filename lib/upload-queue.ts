// Antrean upload foto tamu di browser (tanpa React). Alur per foto:
//   kompres -> minta presigned URL -> PUT langsung ke R2 (XHR, ada progres) -> complete.
// Maks 3 foto paralel, retry otomatis 3x dengan backoff, berhenti saat offline dan
// lanjut sendiri saat sinyal kembali (tanpa menghabiskan jatah retry).

import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_DIMENSION,
  TARGET_UPLOAD_MB,
  UPLOAD_CONTENT_TYPES,
  type ApiError,
  type UploadContentType,
  type UploadTicket,
} from "./upload-rules";

export type QueueItemStatus =
  | "waiting"
  | "compressing"
  | "uploading"
  | "finishing"
  | "retrying"
  | "offline"
  | "done"
  | "error";

export type QueueItem = {
  id: string;
  name: string;
  status: QueueItemStatus;
  /** 0..1, progres PUT ke R2. */
  progress: number;
  previewUrl: string | null;
  error: string | null;
};

export type QueueSnapshot = {
  items: readonly QueueItem[];
  /** Pesan jika antrean berhenti total (kuota penuh, upload ditutup). */
  blocked: string | null;
};

export type UploadQueueOptions = {
  slug: string;
  concurrency?: number;
  maxRetries?: number;
};

type Job = QueueItem & {
  file: File;
  guestName: string | undefined;
  blob: Blob | null;
  contentType: UploadContentType | null;
  photoId: string | null;
  ticket: UploadTicket | null;
  uploaded: boolean;
  retries: number;
  /** Gagal karena jaringan/server: dilanjutkan otomatis saat online kembali. */
  resumable: boolean;
};

// ---------- error ----------

class NetworkError extends Error {
  constructor() {
    super("Koneksi terputus.");
  }
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfterMs: number | null = null,
  ) {
    super(message);
  }
}

class CompressionError extends Error {}

/** Kode error yang menghentikan seluruh antrean, bukan cuma satu foto. */
const BLOCKING_CODES = new Set(["quota_full", "upload_closed", "not_found", "no_guest_token"]);

function isRetryable(error: unknown): boolean {
  if (error instanceof NetworkError) return true;
  if (error instanceof HttpError) {
    return (
      error.status >= 500 ||
      error.status === 429 ||
      error.status === 408 ||
      error.code === "r2_forbidden" ||
      error.code === "not_uploaded"
    );
  }
  return false;
}

// ---------- jaringan ----------

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw new NetworkError();
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as Partial<ApiError> | null;
    const retryAfter = Number(res.headers.get("retry-after"));
    throw new HttpError(
      res.status,
      data?.error ?? "http_error",
      data?.message ?? "Gagal menghubungi server.",
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : null,
    );
  }
  return (await res.json()) as T;
}

/** PUT ke presigned URL R2. XHR (bukan fetch) karena butuh progres upload. */
function putToR2(url: string, blob: Blob, contentType: string, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    // Sinyal venue bisa sangat lambat; 1,5 MB di 2G butuh beberapa menit.
    xhr.timeout = 5 * 60 * 1000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      // 403 dari R2 = signature kedaluwarsa/tidak cocok: minta URL baru.
      if (xhr.status === 403) return reject(new HttpError(403, "r2_forbidden", "Link upload kedaluwarsa."));
      reject(new HttpError(xhr.status, "r2_error", "Penyimpanan foto sedang bermasalah."));
    };
    xhr.onerror = () => reject(new NetworkError());
    xhr.ontimeout = () => reject(new NetworkError());
    xhr.send(blob);
  });
}

// ---------- kompresi ----------

let webpSupport: boolean | undefined;

/** Safari (dan sebagian browser lama) tidak bisa encode webp dari canvas. */
function canEncodeWebp(): boolean {
  if (webpSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      webpSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
    } catch {
      webpSupport = false;
    }
  }
  return webpSupport;
}

function isUploadType(type: string): type is UploadContentType {
  return (UPLOAD_CONTENT_TYPES as readonly string[]).includes(type);
}

async function compressPhoto(file: File): Promise<{ blob: Blob; contentType: UploadContentType }> {
  // Dimuat saat dibutuhkan supaya halaman tamu tetap ringan saat pertama dibuka.
  const { default: imageCompression } = await import("browser-image-compression");
  const run = (fileType: UploadContentType) =>
    imageCompression(file, {
      maxSizeMB: TARGET_UPLOAD_MB,
      maxWidthOrHeight: MAX_UPLOAD_DIMENSION,
      fileType,
      initialQuality: 0.85,
      useWebWorker: true,
      // Digambar ulang lewat canvas: orientasi EXIF diterapkan ke piksel, metadata
      // (termasuk lokasi GPS) dibuang.
      preserveExif: false,
    });

  let out: Blob;
  try {
    out = await run(canEncodeWebp() ? "image/webp" : "image/jpeg");
    // Browser yang diam-diam jatuh ke PNG saat diminta webp: ulang sebagai jpeg.
    if (!isUploadType(out.type)) out = await run("image/jpeg");
  } catch {
    throw new CompressionError("Format foto ini tidak didukung di HP ini.");
  }
  if (!isUploadType(out.type)) throw new CompressionError("Format foto ini tidak didukung di HP ini.");
  if (out.size > MAX_UPLOAD_BYTES) throw new CompressionError("Foto terlalu besar.");
  return { blob: out, contentType: out.type };
}

// ---------- antrean ----------

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 1 s, 2 s, 4 s (+ jitter) agar ratusan HP tidak mengulang bersamaan. */
function backoffMs(retry: number, retryAfterMs: number | null): number {
  const base = 1000 * 2 ** (retry - 1);
  return Math.max(base + Math.random() * 500, retryAfterMs ?? 0);
}

/** Sisa umur URL minimal sebelum dipakai; di bawah ini minta URL baru. */
const TICKET_MARGIN_MS = 60 * 1000;

let localIdCounter = 0;

export class UploadQueue {
  private jobs: Job[] = [];
  private active = 0;
  private blocked: string | null = null;
  private snapshot: QueueSnapshot = { items: [], blocked: null };
  private listeners = new Set<() => void>();
  private onlineWaiters: Array<() => void> = [];
  private readonly concurrency: number;
  private readonly maxRetries: number;

  constructor(private readonly options: UploadQueueOptions) {
    this.concurrency = options.concurrency ?? 3;
    this.maxRetries = options.maxRetries ?? 3;
  }

  // --- store untuk useSyncExternalStore ---

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): QueueSnapshot => this.snapshot;

  private emit() {
    this.snapshot = {
      items: this.jobs.map(({ id, name, status, progress, previewUrl, error }) => ({
        id,
        name,
        status,
        progress,
        previewUrl,
        error,
      })),
      blocked: this.blocked,
    };
    for (const listener of this.listeners) listener();
  }

  private update(job: Job, patch: Partial<Job>) {
    Object.assign(job, patch);
    this.emit();
  }

  // --- aksi dari UI ---

  add(files: Iterable<File>, guestName: string) {
    if (this.blocked) return;
    const name = guestName.trim() || undefined;
    for (const file of files) {
      this.jobs.push({
        id: `f${++localIdCounter}`,
        name: file.name,
        status: "waiting",
        progress: 0,
        previewUrl: null,
        error: null,
        file,
        guestName: name,
        blob: null,
        contentType: null,
        photoId: null,
        ticket: null,
        uploaded: false,
        retries: 0,
        resumable: false,
      });
    }
    this.emit();
    this.pump();
  }

  /** Ulang manual foto yang gagal (jatah retry di-reset). */
  retry(id: string) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job || job.status !== "error" || this.blocked) return;
    this.update(job, { status: "waiting", error: null, retries: 0, resumable: false });
    this.pump();
  }

  retryAll() {
    for (const job of this.jobs) if (job.status === "error") this.retry(job.id);
  }

  /** Bersihkan foto yang sudah terkirim (untuk "Upload lagi"). */
  clearDone() {
    this.jobs = this.jobs.filter((job) => {
      if (job.status !== "done") return true;
      if (job.previewUrl) URL.revokeObjectURL(job.previewUrl);
      return false;
    });
    this.emit();
  }

  // --- mesin ---

  /** Panggil saat event `online` browser (dipasang oleh komponen UI). */
  resume = () => {
    const waiters = this.onlineWaiters;
    this.onlineWaiters = [];
    for (const resolve of waiters) resolve();
    // Foto yang gagal karena jaringan dilanjutkan otomatis.
    for (const job of this.jobs) {
      if (job.status === "error" && job.resumable && !this.blocked) {
        Object.assign(job, { status: "waiting", error: null, retries: 0, resumable: false });
      }
    }
    this.pump();
  };

  private async waitOnline(job: Job) {
    if (navigator.onLine) return;
    const previous = job.status;
    this.update(job, { status: "offline" });
    await new Promise<void>((resolve) => this.onlineWaiters.push(resolve));
    this.update(job, { status: previous });
  }

  private pump() {
    while (this.active < this.concurrency && !this.blocked) {
      const next = this.jobs.find((j) => j.status === "waiting");
      if (!next) break;
      this.active++;
      // Tandai langsung agar loop tidak mengambil foto yang sama dua kali.
      next.status = next.blob ? "uploading" : "compressing";
      void this.run(next).finally(() => {
        this.active--;
        this.pump();
      });
    }
    this.emit();
  }

  private block(message: string) {
    this.blocked = message;
    for (const job of this.jobs) {
      if (job.status === "waiting") Object.assign(job, { status: "error", error: message, resumable: false });
    }
    this.emit();
  }

  private async run(job: Job) {
    if (!job.blob) {
      this.update(job, { status: "compressing" });
      try {
        const { blob, contentType } = await compressPhoto(job.file);
        this.update(job, { blob, contentType, previewUrl: URL.createObjectURL(blob) });
      } catch (error) {
        const message = error instanceof CompressionError ? error.message : "Foto tidak bisa diproses.";
        this.update(job, { status: "error", error: message, resumable: false });
        return;
      }
    }

    for (;;) {
      try {
        await this.waitOnline(job);
        await this.sendOnce(job);
        // File sudah di server: lepas blob dari memori (preview tetap ada).
        this.update(job, { status: "done", progress: 1, blob: null });
        return;
      } catch (error) {
        if (error instanceof HttpError && BLOCKING_CODES.has(error.code)) {
          this.update(job, { status: "error", error: error.message, resumable: false });
          this.block(error.message);
          return;
        }
        if (error instanceof HttpError && error.code === "r2_forbidden") job.ticket = null;
        if (error instanceof HttpError && error.code === "not_uploaded") job.uploaded = false;

        if (!isRetryable(error)) {
          const message = error instanceof Error ? error.message : "Gagal mengirim foto.";
          this.update(job, { status: "error", error: message, resumable: false });
          return;
        }
        // Offline: tunggu sinyal di awal loop berikutnya, jatah retry tidak berkurang.
        if (!navigator.onLine) continue;

        if (job.retries >= this.maxRetries) {
          this.update(job, {
            status: "error",
            error: "Gagal mengirim. Periksa sinyal lalu coba lagi.",
            resumable: true,
          });
          return;
        }
        const retries = job.retries + 1;
        this.update(job, { status: "retrying", retries, progress: 0 });
        await sleep(backoffMs(retries, error instanceof HttpError ? error.retryAfterMs : null));
      }
    }
  }

  /** Satu percobaan dari langkah yang belum selesai. Melempar error jika gagal. */
  private async sendOnce(job: Job) {
    const { blob, contentType } = job;
    if (!blob || !contentType) throw new Error("Foto belum dikompres.");

    if (!job.uploaded) {
      if (!job.ticket || job.ticket.expiresAt - TICKET_MARGIN_MS < Date.now()) {
        try {
          job.ticket = await postJson<UploadTicket>(
            `/api/events/${encodeURIComponent(this.options.slug)}/uploads`,
            {
              contentType,
              size: blob.size,
              guestName: job.guestName,
              photoId: job.photoId ?? undefined,
            },
          );
          job.photoId = job.ticket.photoId;
        } catch (error) {
          // Percobaan sebelumnya ternyata sudah sampai di R2: lanjut ke complete.
          if (!(error instanceof HttpError && error.code === "already_uploaded")) throw error;
          job.uploaded = true;
        }
      }
      if (!job.uploaded && job.ticket) {
        const ticket = job.ticket;
        this.update(job, { status: "uploading", progress: 0 });
        await putToR2(ticket.uploadUrl, blob, contentType, (progress) => this.update(job, { progress }));
        job.uploaded = true;
      }
    }

    this.update(job, { status: "finishing", progress: 1 });
    await postJson(`/api/photos/${job.photoId}/complete`, {});
  }
}
