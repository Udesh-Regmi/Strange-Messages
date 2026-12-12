import { ImageResponse } from "next/og";

import { normalizeVisibility } from "@/lib/wish";
import { fetchWishById } from "@/modules/wishes/wish.service";
import { toLinkView } from "@/modules/wishes/wish.presenter";
import { getCurrentSession } from "@/modules/safety/session";
import { isWishOwner } from "@/lib/wish";
import { loadOgFont, ogFonts } from "@/lib/og-font";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A wish on Strange Messages";

type Props = { params: Promise<{ wishId: string }> };

export default async function OgImage({ params }: Props) {
  const { wishId } = await params;
  const wish = await fetchWishById(wishId);
  const session = await getCurrentSession();
  const username = (session?.user as { username?: string } | undefined)?.username ?? null;

  const visibility = wish ? normalizeVisibility(wish.visibility) : "private";
  const isPrivateHidden = !wish || (visibility === "private" && !isWishOwner(wish, username));

  if (isPrivateHidden) {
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
          A wish for you
        </div>
      ),
      { ...size, fonts: ogFonts(await loadOgFont()) }
    );
  }

  // Link-view OG may show the recipient (Phase D); built via the presenter.
  const linkWish = toLinkView(wish);
  const cover = visibility === "private" ? undefined : linkWish.imageUrls?.[0];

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
            width: cover ? "58%" : "100%",
          }}
        >
          <div style={{ fontSize: 28, color: "#2F4B7C", letterSpacing: 4 }}>STRANGE MESSAGES</div>
          <div style={{ fontSize: 72, marginTop: 24, lineHeight: 1.1 }}>
            A wish for {linkWish.recipientName}
          </div>
          <div
            style={{
              fontSize: 32,
              marginTop: 24,
              lineHeight: 1.4,
              color: "#6B6B70",
              fontFamily: "Helvetica, Arial, sans-serif",
            }}
          >
            {linkWish.description.slice(0, 140)}
          </div>
        </div>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            style={{ width: "42%", height: "100%", objectFit: "cover" }}
          />
        ) : null}
      </div>
    ),
    { ...size, fonts: ogFonts(await loadOgFont()) }
  );
}
