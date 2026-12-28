import { ImageResponse } from "next/og";
import { COMPANY } from "@/lib/company";

export const alt = `${COMPANY.brandName} — Kumpulkan foto tamu acara lewat satu QR code`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#fbf6ee",
          color: "#221c18",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top bar: brand badge + domain */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "16px",
                backgroundColor: "#e8566c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontSize: "28px",
                fontWeight: 700,
                boxShadow: "4px 4px 0 0 #221c18",
              }}
            >
              G
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                {COMPANY.brandName}
              </span>
              <span style={{ fontSize: "16px", color: "#5e554d" }}>{COMPANY.domain}</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              backgroundColor: "#ffffff",
              border: "2px solid #221c18",
              borderRadius: "999px",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#1f7a6d",
              }}
            />
            Tanpa aplikasi · Tanpa daftar akun
          </div>
        </div>

        {/* Main headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Kenang acaramu</span>
            <span>
              dari <span style={{ color: "#e8566c" }}>ratusan sudut.</span>
            </span>
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#5e554d",
              maxWidth: "820px",
            }}
          >
            Tamu cukup scan QR di meja, kirim foto dari HP, langsung tampil di layar acara dan terkumpul jadi satu
            album.
          </div>
        </div>

        {/* Bottom feature pills */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "14px" }}>
            {["Nikahan & Wisuda", "Slideshow Langsung", "Bayar Sekali per Acara"].map((pill) => (
              <div
                key={pill}
                style={{
                  backgroundColor: "#f3e8d6",
                  color: "#221c18",
                  borderRadius: "999px",
                  padding: "10px 20px",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                {pill}
              </div>
            ))}
          </div>
          <div
            style={{
              backgroundColor: "#f2a93b",
              color: "#221c18",
              border: "2px solid #221c18",
              borderRadius: "999px",
              padding: "10px 24px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Mulai Gratis
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
