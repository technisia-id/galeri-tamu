"use client";

import { COMPANY, supportWhatsappUrl } from "@/lib/company";

/**
 * Fallback terakhir jika root layout sendiri gagal dimuat.
 * Memakai HTML + inline style murni agar tidak bergantung pada stylesheet atau provider apa pun.
 */
const buttonStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 10,
  border: "1px solid #d6cfc7",
  background: "white",
  color: "#221c18",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  margin: 4,
};

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <html lang="id">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#fbf6ee", color: "#221c18" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center", background: "white", padding: 28, borderRadius: 16, border: "1px solid rgba(34,28,24,0.1)" }}>
            <h2 style={{ fontSize: 20, margin: "0 0 8px" }}>{COMPANY.brandName} gagal dimuat</h2>
            <p style={{ color: "#5c5149", fontSize: 14, lineHeight: 1.5, margin: 0 }}>
              Periksa koneksi internet, lalu coba lagi. Bila terus terjadi, buka {COMPANY.brandName}{" "}
              langsung di Chrome atau Safari (bukan dari dalam WhatsApp/Instagram).
            </p>
            {digest && <p style={{ color: "#8a7d73", fontSize: 12, marginTop: 10 }}>Kode: {digest}</p>}
            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                style={{ ...buttonStyle, background: "#221c18", color: "#fbf6ee", borderColor: "#221c18" }}
                onClick={() => retry()}
              >
                Coba lagi
              </button>
              <button
                type="button"
                style={buttonStyle}
                onClick={() => {
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- root layout rusak, perlu muat ulang penuh
                  window.location.assign("/login?session_reset=1");
                }}
              >
                Ke halaman masuk
              </button>
            </div>
            <p style={{ marginTop: 16, marginBottom: 0, fontSize: 12 }}>
              <a
                href={supportWhatsappUrl(`Halo CS ${COMPANY.brandName}, halaman utama gagal dimuat`)}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#047857", fontWeight: 600 }}
              >
                Tanya CS di WhatsApp ({COMPANY.supportPhoneDisplay})
              </a>
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
