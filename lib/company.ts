// Satu-satunya sumber kebenaran untuk identitas perusahaan, kontak, dan teks legal.
// Semua halaman legal, footer, kontak, dan FAQ membaca dari sini.

export const COMPANY = {
  brandName: "Galeri Tamu",
  domain: "galeritamu.online",
  url: "https://galeritamu.online",
  legalName: "PT Technisia Inovasi Mandiri",
  nib: "2808250059358",
  addressFull:
    "Jl. KH Fudholi, Kp. Cabang Lio, Ds. Karang Asih, Kec. Cikarang Utara, Kab. Bekasi, Jawa Barat",
  addressShort: "Cikarang Utara, Kab. Bekasi, Jawa Barat",
  email: "help@galeritamu.online",
  emailHref: "mailto:help@galeritamu.online",
  supportPhoneDisplay: "0851-1725-7123",
  supportWhatsappHref: "https://wa.me/6285117257123",
  paymentGateway: "Duitku",
  paymentMethods: "QRIS, GoPay, ShopeePay, dan transfer bank",
  transitionPayeeName: "Ferdinand Felix",
  transitionPayeeRole: "Direktur Utama PT Technisia Inovasi Mandiri",
} as const;

export const LEGAL_LAST_UPDATED = "25 Desember 2026";

export const LEGAL_LINKS = [
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan", shortLabel: "Syarat" },
  { href: "/kebijakan-privasi", label: "Kebijakan Privasi", shortLabel: "Privasi" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund", shortLabel: "Refund" },
  { href: "/kontak", label: "Kontak", shortLabel: "Kontak" },
] as const;

export const FOOTER_ATTRIBUTION = `${COMPANY.brandName} adalah produk ${COMPANY.legalName} · NIB ${COMPANY.nib} · ${COMPANY.addressShort} · Pembayaran diproses oleh ${COMPANY.paymentGateway}`;

/** Bangun tautan WhatsApp CS dengan pesan pembuka opsional. */
export function supportWhatsappUrl(message?: string): string {
  if (!message) return COMPANY.supportWhatsappHref;
  return `${COMPANY.supportWhatsappHref}?text=${encodeURIComponent(message)}`;
}
