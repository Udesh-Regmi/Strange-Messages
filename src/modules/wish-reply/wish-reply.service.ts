import { connectToDatabase } from "@/lib/database";
import { createNotification } from "@/modules/notification/notification.service";
import { filterForFeature } from "@/modules/safety/word-filter.service";
import Wish from "@/modules/wishes/wish.model";
import UserModel from "@/modules/user/user.model";
import { WishReplyModel } from "./wish-reply.model";

export class WishReplyError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function postWishReply(input: {
  wishId: string;
  fromUserId: string | null;
  text: string;
}) {
  await connectToDatabase();
  const wish = await Wish.findOne({ wishId: input.wishId })
    .select("createdBy")
    .lean<{ createdBy?: string }>();
  if (!wish?.createdBy) throw new WishReplyError("Wish not found.", 404);

  const owner = await UserModel.findOne({ username: wish.createdBy })
    .select("_id")
    .lean();
  if (!owner) throw new WishReplyError("Wish not found.", 404);
  const toUserId = owner._id.toString();

  // The owner replying to their own wish page is a no-op in the UI; guard anyway.
  if (input.fromUserId && input.fromUserId === toUserId) {
    throw new WishReplyError("This is your own wish.", 400);
  }

  const filtered = filterForFeature("anonQuestion", input.text);
  if (filtered.blocked) {
    throw new WishReplyError("That note contains words we cannot accept.", 400);
  }

  const reply = await WishReplyModel.create({
    wishId: input.wishId,
    toUserId,
    fromUserId: input.fromUserId,
    text: filtered.text,
  });
  await createNotification(toUserId, "wish_reply", `/wish/${input.wishId}`);
  return { replyId: reply._id.toString(), masked: filtered.matchedWords.length > 0 };
}

export async function listWishRepliesFor(toUserId: string) {
  await connectToDatabase();
  const docs = await WishReplyModel.find({ toUserId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    wishId: doc.wishId,
    text: doc.text,
    createdAt: doc.createdAt.toISOString(),
  }));
}
