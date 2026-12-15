import "server-only";
import { headers } from "next/headers";

/** URL publik aplikasi: NEXT_PUBLIC_APP_URL jika di-set, selain itu host dari request. */
export async function getAppBaseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/+$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function getGuestEventUrl(slug: string): Promise<string> {
  return `${await getAppBaseUrl()}/e/${slug}`;
}
