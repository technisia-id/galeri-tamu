import { COMPANY } from "@/lib/company";

/**
 * Helper sisi klien untuk mendeteksi browser dalam aplikasi (in-app browser)
 * dan mengubah kendala koneksi Clerk menjadi panduan yang bisa langsung diikuti organizer.
 */

export const AUTH_CONNECTION_MESSAGE =
  `Halaman masuk tidak bisa terhubung ke layanan login. Buka ${COMPANY.brandName} langsung di Chrome atau Safari ` +
  "(bukan dari dalam WhatsApp/Instagram), atau coba mode penyamaran, lalu ulangi.";

/**
 * Deteksi browser bawaan aplikasi sosial (WhatsApp, Instagram, Facebook, TikTok, Line, dll.)
 * yang sering memblokir cookie Clerk dan ditolak Google OAuth (`403 disallowed_useragent`).
 *
 * Klausa terakhir menangkap WKWebView iOS tanpa nama aplikasi: semua browser iOS asli
 * (Safari, Chrome, Firefox, Edge) membawa token `Safari/`, sedangkan WKWebView polos tidak.
 */
export function isInAppBrowser(userAgent: string): boolean {
  if (
    /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|TikTok|musical_ly|Twitter|MicroMessenger|Snapchat|LinkedInApp|; wv\)/i.test(
      userAgent,
    )
  ) {
    return true;
  }
  return /iPhone|iPad|iPod/.test(userAgent) && !/Safari\//.test(userAgent);
}

/**
 * Intent URL untuk Android agar pengguna bisa langsung membuka halaman yang sama di Chrome.
 * iOS tidak punya mekanisme setara — pengguna perlu memilih "Buka di Safari" dari menu aplikasi.
 */
export function androidChromeIntentUrl(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const scheme = url.protocol.replace(":", "");
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}
