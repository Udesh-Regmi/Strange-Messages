import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDatabase } from "@/lib/database";
import { AnonQuestionModel } from "@/modules/anon-question/anon-question.model";
import { ThreadModel, ReplyModel, ReactionModel } from "@/modules/threads/threads.model";
import { BlockModel } from "@/modules/safety/block.model";
import { MuteModel } from "@/modules/safety/mute.model";
import { ReportModel } from "@/modules/safety/report.model";
import { getCurrentUserId } from "@/modules/safety/session";
import { NotificationModel } from "@/modules/notification/notification.model";
import { SavedItemModel } from "@/modules/saved/saved.model";
import { SuggestionLogModel } from "@/modules/connection/connection.model";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import { WishReplyModel } from "@/modules/wish-reply/wish-reply.model";
import UserModel from "@/modules/user/user.model";

const bodySchema = z.object({ confirm: z.literal(true) });

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Confirmation required." }, { status: 400 });
  }

  await connectToDatabase();
  const user = await UserModel.findById(userId).select("_id").lean();
  if (!user) {
    return NextResponse.json({ success: false, message: "Account not found." }, { status: 404 });
  }

  // Cascade the user's own social footprint. Wish pages they created keep
  // existing (they were shared anonymously) but no longer link to an account.
  const myThreadIds = (
    await ThreadModel.find({ authorId: userId }).select("_id").lean()
  ).map((t) => t._id.toString());
  const myReplyIds = (
    await ReplyModel.find({ authorId: userId }).select("_id").lean()
  ).map((r) => r._id.toString());

  await Promise.all([
    VibeCardModel.deleteMany({ userId }),
    NotificationModel.deleteMany({ userId }),
    SavedItemModel.deleteMany({ userId }),
    SuggestionLogModel.deleteMany({ viewerId: userId }),
    BlockModel.deleteMany({ $or: [{ blockerId: userId }, { blockedId: userId }] }),
    MuteModel.deleteMany({ userId }),
    AnonQuestionModel.deleteMany({ $or: [{ toUserId: userId }, { fromUserId: userId }] }),
    WishReplyModel.deleteMany({ $or: [{ toUserId: userId }, { fromUserId: userId }] }),
    ReportModel.deleteMany({ reporterId: userId }),
    ReactionModel.deleteMany({
      $or: [
        { userId },
        { targetType: "thread", targetId: { $in: myThreadIds } },
        { targetType: "reply", targetId: { $in: myReplyIds } },
      ],
    }),
    ReplyModel.deleteMany({ $or: [{ authorId: userId }, { threadId: { $in: myThreadIds } }] }),
    ThreadModel.deleteMany({ authorId: userId }),
  ]);
  await UserModel.deleteOne({ _id: userId });

  return NextResponse.json({ success: true, message: "Account deleted." });
}
