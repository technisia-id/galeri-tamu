import "server-only";
import sharp from "sharp";
import type { DemoModerationMeta } from "@/db/schema";

// Bot Penjaga Galeri (Vercel-optimized, ultra-ringan, < 1MB bundle, < 90MB RAM):
// - Layer 1: Filter teks terlarang (ID + EN, tahan leetspeak & huruf berulang).
// - Layer 2: Cloud Vision AI (otomatis aktif jika OPENAI_API_KEY atau GEMINI_API_KEY di-set).
//   * OpenAI `omni-moderation-latest` (GRATIS di API OpenAI, mendukung gambar + teks).
//   * Gemini `gemini-2.0-flash` (ada kuota gratis di Google AI Studio).
// - Layer 3: Validasi gambar sharp + heuristik eksposur kulit YCbCr (selalu aktif sebagai
//   pengaman cepat ~15ms walau tanpa API key eksternal).

export type ModerationResult =
  | { ok: true; meta: DemoModerationMeta }
  | { ok: false; category: string; message: string; meta?: DemoModerationMeta };

// ---------- Layer 1: Filter Teks ----------

const BLOCKED_WORDS = [
  // Konten senonoh / pornografi (ID & EN)
  "bokep",
  "porno",
  "porn",
  "xxx",
  "nsfw",
  "hentai",
  "jav",
  "bugil",
  "telanjang",
  "colmek",
  "coli",
  "ngentot",
  "ngewe",
  "kontol",
  "memek",
  "pepek",
  "jembut",
  "toket",
  "pentil",
  "sange",
  "openbo",
  "open bo",
  "vcs",
  "lonte",
  "pelacur",
  "perek",
  "jalang",
  "nude",
  "nudes",
  "naked",
  "boobs",
  "tits",
  "pussy",
  "dick",
  "cock",
  "blowjob",
  "handjob",
  "fuck",
  "bitch",
  "slut",
  "whore",
  // Kekerasan / gore / judi spam
  "gore",
  "bunuhdiri",
  "slotgacor",
  "judol",
  "judionline",
  "maxwin",
  "gacor777",
];

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  "$": "s",
  "!": "i",
};

/** Normalisasi teks: huruf kecil, ubah leetspeak, rapatkan huruf berulang (boookep -> bokep). */
export function normalizeForModeration(input: string): string {
  const lower = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  const unleet = lower.replace(/[013457@$!]/g, (ch) => LEET_MAP[ch] ?? ch);
  return unleet.replace(/(.)\1{2,}/g, "$1");
}

export function checkTextSafety(text: string | null | undefined): { ok: true } | { ok: false; message: string } {
  if (!text || !text.trim()) return { ok: true };
  const normalized = normalizeForModeration(text);
  const compact = normalized.replace(/[^a-z0-9]/g, "");
  const words = normalized.split(/[^a-z0-9]+/).filter(Boolean);

  for (const bad of BLOCKED_WORDS) {
    const cleanBad = bad.replace(/\s+/g, "");
    if (bad.includes(" ")) {
      if (normalized.includes(bad) || compact.includes(cleanBad)) {
        return {
          ok: false,
          message: "Teks ditolak oleh Bot Penjaga Galeri karena mengandung kata yang tidak pantas.",
        };
      }
      continue;
    }
    // Kata pendek (<= 4 huruf) dicocokkan utuh per kata agar tidak false-positive (mis. "jav" di "javascript").
    if (cleanBad.length <= 4) {
      if (words.includes(cleanBad)) {
        return {
          ok: false,
          message: "Teks ditolak oleh Bot Penjaga Galeri karena mengandung kata yang tidak pantas.",
        };
      }
    } else if (compact.includes(cleanBad)) {
      return {
        ok: false,
        message: "Teks ditolak oleh Bot Penjaga Galeri karena mengandung kata yang tidak pantas.",
      };
    }
  }
  return { ok: true };
}

// ---------- Layer 2A: OpenAI Omni-Moderation (Gratis & Ringan) ----------

const OPENAI_BLOCK_THRESHOLDS: Record<string, { threshold: number; label: string }> = {
  sexual: { threshold: 0.25, label: "konten senonoh/seksual" },
  "sexual/minors": { threshold: 0.05, label: "konten eksploitasi terlarang" },
  "violence/graphic": { threshold: 0.35, label: "kekerasan ekstrem/gore" },
  "self-harm": { threshold: 0.35, label: "konten membahayakan diri" },
  "self-harm/intent": { threshold: 0.35, label: "konten membahayakan diri" },
  "hate/threatening": { threshold: 0.4, label: "ujaran kebencian/ancaman" },
};

export function evaluateOpenAiScores(
  flagged: boolean,
  scores: Record<string, number>,
): { safe: boolean; category?: string; message?: string } {
  for (const [category, rule] of Object.entries(OPENAI_BLOCK_THRESHOLDS)) {
    if ((scores[category] ?? 0) >= rule.threshold) {
      return {
        safe: false,
        category,
        message: `Foto ditolak oleh Bot Penjaga Galeri: terdeteksi ${rule.label}.`,
      };
    }
  }
  if (flagged) {
    return {
      safe: false,
      category: "flagged",
      message: "Foto ditolak oleh Bot Penjaga Galeri: konten kurang pantas untuk galeri publik.",
    };
  }
  return { safe: true };
}

async function openAiModerationCheck(smallJpegBase64: string): Promise<ModerationResult | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: "omni-moderation-latest",
        input: [{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${smallJpegBase64}` } }],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: Array<{ flagged?: boolean; category_scores?: Record<string, number> }>;
    };
    const first = data.results?.[0];
    if (!first) return null;

    const scores = Object.fromEntries(
      Object.entries(first.category_scores ?? {}).map(([k, v]) => [k, Number(v.toFixed(4))]),
    );
    const verdict = evaluateOpenAiScores(Boolean(first.flagged), scores);
    if (!verdict.safe) {
      return {
        ok: false,
        category: verdict.category ?? "openai_moderation",
        message: verdict.message ?? "Foto ditolak oleh Bot Penjaga Galeri.",
        meta: { engine: "openai-omni-moderation", scores },
      };
    }
    return { ok: true, meta: { engine: "openai-omni-moderation", scores } };
  } catch (err) {
    console.warn("[moderation] OpenAI Moderation dilewati karena error:", err);
    return null;
  }
}

// ---------- Layer 2B: Gemini Vision (Opsional via GEMINI_API_KEY) ----------

async function geminiVisionCheck(smallJpegBase64: string): Promise<ModerationResult | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'You are a strict public family-friendly photo gallery moderator. Inspect this image. Reply ONLY valid JSON: {"safe": boolean, "reason": "short Indonesian reason if unsafe"}. Mark safe=false for nudity, sexual/suggestive content, pornography, hentai, gore, graphic violence, self-harm, hate symbols, or illegal drugs.',
                },
                {
                  inline_data: { mime_type: "image/jpeg", data: smallJpegBase64 },
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0 },
        }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { safe?: boolean; reason?: string };
    if (typeof parsed.safe !== "boolean") return null;

    if (!parsed.safe) {
      return {
        ok: false,
        category: "gemini_vision",
        message: `Foto ditolak oleh Bot Penjaga Galeri: ${parsed.reason || "konten tidak pantas untuk galeri publik."}`,
        meta: { engine: "gemini-2.0-flash", scores: { safe: 0 } },
      };
    }
    return { ok: true, meta: { engine: "gemini-2.0-flash", scores: { safe: 1 } } };
  } catch (err) {
    console.warn("[moderation] Gemini Vision dilewati karena error:", err);
    return null;
  }
}

// ---------- Layer 3: Heuristik Cepat YCbCr (sharp, ~15ms, tanpa dependency berat) ----------

export function evaluateSkinHeuristic(overallRatio: number, centerRatio: number): boolean {
  return overallRatio < 0.52 && !(overallRatio >= 0.42 && centerRatio >= 0.62);
}

async function skinHeuristicCheck(imageBytes: Uint8Array): Promise<ModerationResult> {
  const { data, info } = await sharp(imageBytes)
    .autoOrient()
    .resize(128, 128, { fit: "inside" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const totalPixels = width * height;
  let skinPixels = 0;
  let centerPixels = 0;
  let centerSkin = 0;

  const xMin = Math.floor(width * 0.2);
  const xMax = Math.ceil(width * 0.8);
  const yMin = Math.floor(height * 0.2);
  const yMax = Math.ceil(height * 0.8);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const isSkin = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && r > 95 && g > 40 && b > 20 && r > g && r > b;
      const inCenter = x >= xMin && x < xMax && y >= yMin && y < yMax;

      if (isSkin) skinPixels++;
      if (inCenter) {
        centerPixels++;
        if (isSkin) centerSkin++;
      }
    }
  }

  const overallRatio = totalPixels > 0 ? skinPixels / totalPixels : 0;
  const centerRatio = centerPixels > 0 ? centerSkin / centerPixels : 0;
  const scores = {
    SkinOverall: Number(overallRatio.toFixed(3)),
    SkinCenter: Number(centerRatio.toFixed(3)),
  };

  if (!evaluateSkinHeuristic(overallRatio, centerRatio)) {
    return {
      ok: false,
      category: "skin_exposure",
      message: "Foto ditolak oleh Bot Penjaga Galeri: terdeteksi eksposur kulit berlebih yang kurang pantas.",
      meta: { engine: "heuristic-ycbcr", scores },
    };
  }
  return { ok: true, meta: { engine: "heuristic-ycbcr", scores } };
}

/**
 * Jalankan Bot Penjaga Galeri pada gambar sebelum disimpan ke R2/DB.
 */
export async function checkImageSafety(imageBytes: Uint8Array): Promise<ModerationResult> {
  let meta;
  try {
    meta = await sharp(imageBytes, { autoOrient: true, failOn: "error" }).metadata();
  } catch {
    return {
      ok: false,
      category: "invalid_image",
      message: "File tidak dapat dibaca sebagai gambar yang valid.",
    };
  }
  if (!meta.width || !meta.height || meta.width < 32 || meta.height < 32) {
    return {
      ok: false,
      category: "invalid_image",
      message: "Resolusi gambar terlalu kecil (minimal 32×32 piksel).",
    };
  }

  // Jika API Vision AI tersedia (OPENAI_API_KEY / GEMINI_API_KEY), buat thumbnail kecil 384px sekali saja.
  const hasCloudVision = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
  if (hasCloudVision) {
    const smallJpeg = await sharp(imageBytes)
      .autoOrient()
      .resize(384, 384, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 75 })
      .toBuffer();
    const base64 = smallJpeg.toString("base64");

    const openAi = await openAiModerationCheck(base64);
    if (openAi) {
      if (!openAi.ok) return openAi;
      const gemini = await geminiVisionCheck(base64);
      if (gemini && !gemini.ok) return gemini;
      return openAi;
    }

    const gemini = await geminiVisionCheck(base64);
    if (gemini) return gemini;
  }

  // Fallback ringan built-in (selalu jalan di lokal & Vercel tanpa API key).
  return skinHeuristicCheck(imageBytes);
}
