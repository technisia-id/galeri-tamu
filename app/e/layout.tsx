import { caveat, fraunces, jakarta } from "@/app/fonts";

// Semua halaman publik /e/[slug]/* memakai font merek yang sama dengan landing dan dashboard.
// Token warna .brand dipasang per halaman (halaman tamu & album memakai kertas hangat,
// sedangkan /live tetap layar penuh gelap untuk proyektor/TV).
export default function PublicEventLayout({ children }: LayoutProps<"/e">) {
  return (
    <div className={`${fraunces.variable} ${jakarta.variable} ${caveat.variable} flex flex-1 flex-col font-jakarta`}>
      {children}
    </div>
  );
}
