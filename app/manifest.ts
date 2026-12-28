import type { MetadataRoute } from "next";
import { COMPANY } from "@/lib/company";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${COMPANY.brandName} — Galeri Foto Acara Lewat QR Code`,
    short_name: COMPANY.brandName,
    description:
      "Kumpulkan foto dari semua tamu acara lewat satu QR code, tampil langsung di layar tanpa instal aplikasi.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf6ee",
    theme_color: "#e8566c",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
