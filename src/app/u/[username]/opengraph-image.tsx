import { ImageResponse } from "next/og";

import { getCurrentUserId } from "@/modules/safety/session";
import { getPublicVibeCard } from "@/modules/vibe-card/vibe-card.service";
import { loadOgFont, ogFonts } from "@/lib/og-font";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Vibe Card on Strange Messages";

type Props = { params: Promise<{ username: string }> };

export default async function OgImage({ params }: Props) {
  const { username } = await params;
  const viewerId = await getCurrentUserId();
  const card = await getPublicVibeCard(username, viewerId);

  if (!card) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#FAFAF9",
            color: "#0B0B0C",
            fontFamily: "Georgia, serif",
            fontSize: 64,
          }}
        >
          Strange Messages
        </div>
      ),
      { ...size, fonts: ogFonts(await loadOgFont()) }
    );
  }

  const name = card.nickname || (card.hideUsername ? "Anonymous" : card.username);
  const showPhoto = card.photoUrl && card.photoMode === "clear";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#FAFAF9",
          color: "#0B0B0C",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: 64,
            width: showPhoto ? "62%" : "100%",
          }}
        >
          <div style={{ fontSize: 28, color: "#2F4B7C", letterSpacing: 4 }}>VIBE CARD</div>
          <div style={{ fontSize: 84, marginTop: 20, lineHeight: 1.1 }}>{name}</div>
          {!card.hideUsername ? (
            <div style={{ fontSize: 34, marginTop: 12, color: "#6B6B70", fontFamily: "Helvetica, Arial, sans-serif" }}>
              @{card.username}
            </div>
          ) : null}
          {card.greenFlag ? (
            <div
              style={{
                fontSize: 34,
                marginTop: 28,
                lineHeight: 1.4,
                color: "#0B0B0C",
                fontFamily: "Helvetica, Arial, sans-serif",
              }}
            >
              {card.greenFlag}
            </div>
          ) : null}
        </div>
        {showPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.photoUrl} alt="" style={{ width: "38%", height: "100%", objectFit: "cover" }} />
        ) : null}
      </div>
    ),
    size
  );
}
