// Upload banner acara langsung dari browser ke Cloudflare R2:
//   kompres di browser -> presignCoverUpload (Server Action) -> PUT langsung ke R2 -> saveEventCover.
// File tidak pernah melewati server Next.js.

import { presignCoverUpload, saveEventCover } from "@/app/(dashboard)/events/cover-actions";
import {
  COVER_MAX_DIMENSION,
  COVER_TARGET_MB,
  MAX_COVER_BYTES,
  UPLOAD_CONTENT_TYPES,
  type UploadContentType,
} from "./upload-rules";

export type PreparedCover = {
  blob: Blob;
  contentType: UploadContentType;
};

export type CoverUploadStage = "compressing" | "uploading" | "saving";

export type CoverUploadCallbacks = {
  onStage?: (stage: CoverUploadStage) => void;
  /** 0..1 progres PUT ke R2. */
  onProgress?: (progress: number) => void;
};

export type CoverUploadResult =
  | { ok: true; coverUrl: string | null }
  | { ok: false; message: string };

let webpSupport: boolean | undefined;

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

/**
 * Kompres foto banner di browser (maks 1920px, target ~0,8 MB, EXIF/GPS dibuang).
 * Dipisah dari langkah upload agar form buat event bisa memvalidasi file lebih dulu
 * sebelum membuat baris event di database.
 */
export async function prepareCoverImage(file: File): Promise<PreparedCover> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih file gambar (JPG, PNG, atau WebP).");
  }

  const { default: imageCompression } = await import("browser-image-compression");
  const run = (fileType: UploadContentType) =>
    imageCompression(file, {
      maxSizeMB: COVER_TARGET_MB,
      maxWidthOrHeight: COVER_MAX_DIMENSION,
      fileType,
      initialQuality: 0.86,
      useWebWorker: true,
      preserveExif: false,
    });

  let out: Blob;
  try {
    out = await run(canEncodeWebp() ? "image/webp" : "image/jpeg");
    if (!isUploadType(out.type)) out = await run("image/jpeg");
  } catch {
    throw new Error("Format foto tidak didukung atau file rusak.");
  }
  if (!isUploadType(out.type)) {
    throw new Error("Format foto tidak didukung di browser ini.");
  }
  if (out.size === 0) {
    throw new Error("File foto kosong.");
  }
  if (out.size > MAX_COVER_BYTES) {
    throw new Error("Ukuran foto terlalu besar setelah dikompres. Pilih foto lain.");
  }
  return { blob: out, contentType: out.type };
}

function putToR2(
  url: string,
  blob: Blob,
  contentType: string,
  onProgress?: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.timeout = 2 * 60 * 1000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      if (xhr.status === 403) return reject(new Error("Link upload kedaluwarsa. Coba lagi."));
      reject(new Error("Gagal mengunggah ke penyimpanan foto. Coba lagi."));
    };
    xhr.onerror = () => reject(new Error("Koneksi terputus saat mengunggah banner."));
    xhr.ontimeout = () => reject(new Error("Waktu unggah habis. Periksa koneksi lalu coba lagi."));
    xhr.send(blob);
  });
}

/** Unggah blob banner yang sudah dikompres ke R2 lalu simpan key-nya di DB. */
export async function uploadPreparedCover(
  eventId: string,
  prepared: PreparedCover,
  callbacks?: CoverUploadCallbacks,
): Promise<CoverUploadResult> {
  callbacks?.onStage?.("uploading");
  callbacks?.onProgress?.(0);

  let presign;
  try {
    presign = await presignCoverUpload({
      eventId,
      contentType: prepared.contentType,
      size: prepared.blob.size,
    });
  } catch {
    return { ok: false, message: "Gagal menghubungi server. Periksa koneksi lalu coba lagi." };
  }
  if (!presign.ok) return { ok: false, message: presign.message };

  try {
    await putToR2(presign.uploadUrl, prepared.blob, prepared.contentType, callbacks?.onProgress);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Gagal mengunggah banner.",
    };
  }

  callbacks?.onStage?.("saving");
  try {
    const saved = await saveEventCover({ eventId, coverKey: presign.coverKey });
    if (!saved.ok) return { ok: false, message: saved.message };
    return { ok: true, coverUrl: saved.coverUrl };
  } catch {
    return { ok: false, message: "Banner terunggah, tapi gagal disimpan. Coba lagi." };
  }
}

/** Kompres + unggah + simpan satu foto banner untuk event yang sudah ada. */
export async function uploadEventCover(
  eventId: string,
  file: File,
  callbacks?: CoverUploadCallbacks,
): Promise<CoverUploadResult> {
  callbacks?.onStage?.("compressing");
  let prepared: PreparedCover;
  try {
    prepared = await prepareCoverImage(file);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Foto tidak bisa diproses.",
    };
  }
  return uploadPreparedCover(eventId, prepared, callbacks);
}
