import { ImageResponse } from "next/og";

import { copy } from "@/config/copy";
import { loadOgFont, ogFonts } from "@/lib/og-font";
import { getThreadDetail } from "@/modules/threads/threads.service";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A thread on Strange Messages";

type Props = { params: Promise<{ threadId: string }> };

export default async function OgImage({ params }: Props) {
  const { threadId } = await params;
  const detail = await getThreadDetail(threadId).catch(() => null);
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
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#F7F5F0",
          color: "#0B0C10",
          fontFamily,
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 5, color: "#2F4B7C", marginBottom: 32 }}>
          {copy.threads.eyebrow.toUpperCase()}
        </div>
        <div style={{ fontSize: 56, lineHeight: 1.25, maxWidth: 1000 }}>
          {detail?.thread.title ?? copy.threads.title}
        </div>
        <div style={{ fontSize: 30, lineHeight: 1.4, color: "#6B6B70", marginTop: 28, maxWidth: 950 }}>
          {detail ? detail.thread.body.slice(0, 200) : copy.threads.body.slice(0, 200)}
        </div>
      </div>
    ),
    { ...size, fonts: ogFonts(fontData) },
  );
}
