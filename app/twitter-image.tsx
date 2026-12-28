import OpenGraphImage from "./opengraph-image";
import { COMPANY } from "@/lib/company";

export const alt = `${COMPANY.brandName} — Kumpulkan foto tamu acara lewat satu QR code`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function TwitterImage() {
  return OpenGraphImage();
}
