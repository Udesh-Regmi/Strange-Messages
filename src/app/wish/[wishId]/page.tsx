import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import QRCode from "qrcode";

import LinkWishView from "@/components/wish/LinkWishView";
import { buildMetadata, snippet } from "@/lib/seo";
import { routes } from "@/config/site";
import { ScheduledCountdown } from "@/components/wish/ScheduledCountdown";
import { NotAvailable } from "@/components/site/NotAvailable";
import { normalizeVisibility, isWishOwner } from "@/lib/wish";
import {
  canOpenWish,
  fetchWishById,
  incrementWishOpens,
  isWishDue,
  markWishDeliveredIfDue,
} from "@/modules/wishes/wish.service";
import { toLinkView } from "@/modules/wishes/wish.presenter";
import { getAskBoxStateForUsername } from "@/modules/anon-question/anon-question.service";
import { getCurrentSession } from "@/modules/safety/session";
import { connectToDatabase } from "@/lib/database";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

const getWish = cache(fetchWishById);

async function viewerUsername(): Promise<string | null> {
  const session = await getCurrentSession();
  return (session?.user as { username?: string } | undefined)?.username ?? null;
}

async function senderNicknameFor(username?: string | null): Promise<string | null> {
  if (!username) return null;
  try {
    await connectToDatabase();
    const { default: UserModel } = await import("@/modules/user/user.model");
    const user = await UserModel.findOne({ username })
      .select("name username")
      .lean<{ name?: string; username: string } | null>();
    return user?.name ?? user?.username ?? null;
  } catch {
    return null;
  }
}

type PageProps = { params: Promise<{ wishId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { wishId } = await params;
  const wish = await getWish(wishId);

  if (!wish) {
    return buildMetadata({ title: "Wish not found", path: routes.wishLink(wishId), index: false });
  }

  const visibility = normalizeVisibility(wish.visibility);
  const username = await viewerUsername();
  const isOwner = isWishOwner(wish, username);

  // Private wishes must not leak their recipient through search/OG metadata.
  // Direct links are always noindex.
  if (visibility === "private" && !isOwner) {
    return buildMetadata({
      title: "A wish",
      path: routes.wishLink(wishId),
      index: false,
      image: null,
    });
  }

  const link = toLinkView(wish);
  return buildMetadata({
    title: `A wish for ${link.recipientName}`,
    description: snippet(link.description, 150),
    path: routes.wishLink(wishId),
    index: false,
    image: visibility === "private" ? null : link.imageUrls?.[0] ?? undefined,
  });
}

export default async function WishPage({ params }: PageProps) {
  const { wishId } = await params;
  const wish = await getWish(wishId);

  if (!wish) notFound();

  const username = await viewerUsername();
  if (!canOpenWish(wish, username)) {
    return <NotAvailable />;
  }

  const isOwner = isWishOwner(wish, username);
  if (!isWishDue(wish) && !isOwner) {
    return (
      <ScheduledCountdown
        recipientName={wish.recipientName}
        scheduledFor={new Date(wish.scheduledFor as string).toISOString()}
      />
    );
  }
  if (isWishDue(wish)) {
    await markWishDeliveredIfDue({
      wishId: wish.wishId,
      createdBy: wish.createdBy,
      scheduledFor: wish.scheduledFor ? new Date(wish.scheduledFor as string).toISOString() : null,
    });
    if (!isOwner) await incrementWishOpens(wish.wishId);
  }

  const wishUrl = `${siteConfig.url.replace(/\/$/, "")}/wish/${wish.wishId}`;
  let qrCodeDataUrl: string | undefined;
  try {
    qrCodeDataUrl = await QRCode.toDataURL(wishUrl, { width: 240, margin: 1 });
  } catch {
    qrCodeDataUrl = undefined;
  }

  const nickname = await senderNicknameFor(wish.createdBy);
  const linkView = toLinkView(wish, { senderNickname: nickname });

  const askBox = await getAskBoxStateForUsername(wish.createdBy);
  const session = await getCurrentSession();
  const viewerId = (session?.user as { _id?: string } | undefined)?._id ?? null;
  const showAskBox = askBox && askBox.toUserId !== viewerId;

  return (
    <LinkWishView
      wish={linkView}
      isOwner={isOwner}
      qrCodeDataUrl={qrCodeDataUrl}
      askBox={showAskBox ? askBox : undefined}
      showReplyBox={!isOwner}
    />
  );
}
