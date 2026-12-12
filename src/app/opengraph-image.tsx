import { ImageResponse } from "next/og";

import { copy } from "@/config/copy";
import { loadOgFont, ogFonts } from "@/lib/og-font";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Strange Messages — say what you feel, stay unknown";

export default async function OgImage() {
  const fontData = await loadOgFont();
  const fontFamily = fontData ? "Inter" : "Georgia, serif";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#F7F5F0",
          color: "#0B0C10",
          fontFamily,
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 30, letterSpacing: 6, color: "#2F4B7C", marginBottom: 36 }}>
          {copy.landing.heroEyebrow.toUpperCase()}
        </div>
        <div style={{ fontSize: 84, lineHeight: 1.1, maxWidth: 980 }}>
          {copy.landing.heroTitleLine1}
        </div>
        <div style={{ fontSize: 84, lineHeight: 1.1, maxWidth: 980 }}>
          {copy.landing.heroTitleLine2}
        </div>
        <div style={{ fontSize: 28, color: "#6B6B70", marginTop: 44, maxWidth: 860 }}>
          {copy.landing.heroBody.slice(0, 140)}
        </div>
      </div>
    ),
    { ...size, fonts: ogFonts(fontData) },
  );
}
