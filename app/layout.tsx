import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { caveat } from "@/app/fonts";
import { PageTransition } from "@/components/page-transition";
import { COMPANY } from "@/lib/company";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DEFAULT_TITLE = `${COMPANY.brandName} — Kumpulkan Foto Tamu Acara Lewat QR Code`;
const DEFAULT_DESCRIPTION =
  "Kumpulkan foto dari semua tamu pernikahan, wisuda, ulang tahun, atau acara kantor lewat satu QR code. Tanpa aplikasi, tanpa daftar akun, langsung tampil di slideshow layar acara.";

export const metadata: Metadata = {
  metadataBase: new URL(COMPANY.url),
  applicationName: COMPANY.brandName,
  title: {
    default: DEFAULT_TITLE,
    template: `%s · ${COMPANY.brandName}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "galeri tamu",
    "kumpulkan foto acara",
    "foto tamu qr code",
    "album foto pernikahan",
    "galeri foto nikahan",
    "slideshow foto acara",
    "live photo wall indonesia",
    "berbagi foto tamu tanpa aplikasi",
    "album foto wisuda",
    "qr code foto tamu",
  ],
  authors: [{ name: COMPANY.legalName, url: COMPANY.url }],
  creator: COMPANY.legalName,
  publisher: COMPANY.legalName,
  category: "photography",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: COMPANY.url,
    siteName: COMPANY.brandName,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf6ee",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PageTransition />
        {children}
      </body>
    </html>
  );
}
