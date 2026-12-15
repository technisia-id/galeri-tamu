import "server-only";
import sharp from "sharp";

// Proses satu foto (dipanggil job QStash). sharp butuh runtime Node.js: route
// pemanggilnya memakai runtime default Node.js (lihat komentar di route).

export const DISPLAY_SIZE = 1600;
export const THUMB_SIZE = 400;

/** Batas piksel input: original dari browser maks 2560px, beri ruang untuk foto panorama. */
const MAX_INPUT_PIXELS = 40_000_000;

export type RenderedVariants = {
  width: number;
  height: number;
  display: Uint8Array;
  thumb: Uint8Array;
};

/** File rusak / bukan gambar: mengulang tidak akan berhasil. */
export class UnsupportedImageError extends Error {}

export async function renderVariants(input: Uint8Array): Promise<RenderedVariants> {
  const base = sharp(input, { autoOrient: true, limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });

  let width: number;
  let height: number;
  try {
    const meta = await base.metadata();
    width = meta.autoOrient.width;
    height = meta.autoOrient.height;
  } catch (error) {
    throw new UnsupportedImageError(error instanceof Error ? error.message : "Format gambar tidak dikenali");
  }

  const [display, thumb] = await Promise.all([
    base
      .clone()
      .resize({ width: DISPLAY_SIZE, height: DISPLAY_SIZE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer(),
    base
      .clone()
      .resize({ width: THUMB_SIZE, height: THUMB_SIZE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 70 })
      .toBuffer(),
  ]);

  return { width, height, display, thumb };
}
