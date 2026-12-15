export const SLUG_MIN = 3;
export const SLUG_MAX = 60;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Pernikahan Andi & Siti 2026" -> "pernikahan-andi-siti-2026" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= SLUG_MIN && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug);
}

/** Slug dasar dari nama acara; nama yang terlalu pendek/tanpa huruf latin diberi awalan "acara". */
export function slugBaseFromName(name: string): string {
  const slug = slugify(name);
  if (slug.length >= SLUG_MIN) return slug;
  return slug ? `acara-${slug}` : "acara";
}

/**
 * Pilih slug unik dari `base` dengan menambah akhiran -2, -3, ... jika sudah dipakai.
 * `taken` berisi slug yang sudah ada dan berawalan `base`.
 */
export function pickUniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; n < 10_000; n++) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, SLUG_MAX - suffix.length).replace(/-+$/g, "")}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw new Error("Tidak bisa membuat slug unik");
}
