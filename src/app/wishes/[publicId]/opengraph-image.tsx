import { ImageResponse } from "next/og";

import { fetchPublicWishByPublicId } from "@/modules/wishes/wish.service";
import { loadOgFont, ogFonts } from "@/lib/og-font";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A shared wish on Strange Messages";

type Props = { params: Promise<{ publicId: string }> };

/** Public OG image: message + occasion only. Never names or relationship. */
export default async function OgImage({ params }: Props) {
  const { publicId } = await params;
  const wish = await fetchPublicWishByPublicId(publicId);
  const fontData = await loadOgFont();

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
          backgroundColor: "#FAFAF9",
          color: "#0B0B0C",
          fontFamily: fontData ? "Inter" : "Georgia, serif",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 32, color: "#2F4B7C", marginBottom: 32 }}>
          {wish?.occassionLabel ?? "A wish"}
        </div>
        <div style={{ fontSize: 48, lineHeight: 1.35, maxWidth: 900 }}>
          {wish ? wish.description.slice(0, 220) : "A wish for you"}
        </div>
        <div style={{ fontSize: 26, color: "#6B6B70", marginTop: 48 }}>
          Strange Messages
        </div>
      </div>
    ),
    { ...size, fonts: ogFonts(fontData) }
  );
}
