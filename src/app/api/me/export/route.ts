import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/database";
import Wish from "@/modules/wishes/wish.model";
import { getBlockedListFor } from "@/modules/safety/block.service";
import { getActiveMutesFor } from "@/modules/safety/mute.service";
import { getCurrentUserId } from "@/modules/safety/session";
import { listNotifications } from "@/modules/notification/notification.service";
import { getInboxFor } from "@/modules/anon-question/anon-question.service";
import { getRawVibeCardByUserId } from "@/modules/vibe-card/vibe-card.service";
import { listWishRepliesFor } from "@/modules/wish-reply/wish-reply.service";
import UserModel from "@/modules/user/user.model";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  await connectToDatabase();
  const user = await UserModel.findById(userId)
    .select("-password -verifyCode -resetToken")
    .lean();
  if (!user) {
    return NextResponse.json({ success: false, message: "Account not found." }, { status: 404 });
  }

  const wishes = await Wish.find({ createdBy: user.username })
    .select("wishId recipientName description relationship occassion visibility scheduledFor createdAt")
    .lean();
  const [vibeCard, blocked, mutes, notifications, questions, wishReplies] = await Promise.all([
    getRawVibeCardByUserId(userId),
    getBlockedListFor(userId),
    getActiveMutesFor(userId),
    listNotifications(userId, 100),
    getInboxFor(userId),
    listWishRepliesFor(userId),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: {
      username: user.username,
      email: user.email,
      name: user.name ?? null,
      isVerified: user.isVerified,
      ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
      allowAnonQuestions: user.allowAnonQuestions,
      anonRequireLogin: user.anonRequireLogin,
      connectionRequestPolicy: user.connectionRequestPolicy,
      notificationPrefs: user.notificationPrefs ?? {},
      createdAt: user.createdAt?.toISOString() ?? null,
    },
    vibeCard,
    wishes: wishes.map((w) => ({
      wishId: w.wishId,
      recipientName: w.recipientName,
      description: w.description,
      relationship: w.relationship,
      occassion: w.occassion,
      visibility: w.visibility ?? "unlisted",
      scheduledFor: w.scheduledFor?.toISOString() ?? null,
      createdAt: w.createdAt?.toISOString() ?? null,
    })),
    blocked: blocked.map((b) => ({
      blockedUserId: b.blockedId,
      createdAt: b.createdAt.toISOString(),
    })),
    muted: mutes.map((m) => ({
      targetType: m.targetType,
      targetId: m.targetId,
      expiresAt: m.expiresAt?.toISOString() ?? null,
    })),
    questionsReceived: questions,
    wishRepliesReceived: wishReplies,
    notifications,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="strange-messages-export-${user.username}.json"`,
    },
  });
}
