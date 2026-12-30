import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const runtime = "edge";
export const alt = `${siteConfig.brandName} — ${siteConfig.subtitleEn}`;
export const size = {
  width: 1200,
  height: 630,
};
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
          background: "linear-gradient(135deg, #092B52 0%, #0D3C70 60%, #082342 100%)",
          padding: "72px 84px",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand row with 4-square logo */}
        <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
          <div
            style={{
              width: "84px",
              height: "84px",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              padding: "10px",
              borderRadius: "16px",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
            }}
          >
            <div style={{ width: "27px", height: "27px", borderRadius: "5px", background: "#FFFFFF" }} />
            <div style={{ width: "27px", height: "27px", borderRadius: "5px", background: "#FFFFFF" }} />
            <div style={{ width: "27px", height: "27px", borderRadius: "5px", background: "#FFFFFF" }} />
            <div style={{ width: "27px", height: "27px", borderRadius: "5px", background: "#FFCC00" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: "42px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              {siteConfig.brandName}
            </div>
            <div style={{ fontSize: "20px", color: "rgba(255,255,255,0.75)", marginTop: "4px" }}>
              Swedish Company &amp; Case Registry Portal
            </div>
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "900px" }}>
          <div
            style={{
              width: "84px",
              height: "6px",
              borderRadius: "999px",
              background: "#FFCC00",
            }}
          />
          <div style={{ fontSize: "58px", fontWeight: 700, lineHeight: 1.12 }}>
            {siteConfig.subtitleEn}
          </div>
          <div style={{ fontSize: "26px", color: "rgba(255,255,255,0.78)" }}>
            {siteConfig.subtitleSv} &middot; Companies &middot; People &middot; Cases
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "rgba(255,255,255,0.7)",
          }}
        >
          <span>{siteConfig.contactCity}</span>
          <span>{siteConfig.contactEmail}</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
