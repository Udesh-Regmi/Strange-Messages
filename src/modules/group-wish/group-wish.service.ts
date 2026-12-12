import { connectToDatabase } from "@/lib/database";
import { isWishOwner } from "@/lib/wish";
import Wish from "@/modules/wishes/wish.model";
import { filterForFeature } from "@/modules/safety/word-filter.service";
import { GroupWishMessageModel } from "./group-wish.model";

export type GroupWishMessageView = {
  id: string;
  authorLabel: string;
  text: string;
  status: string;
  createdAt: string;
};

async function assertWishExists(wishId: string) {
  const wish = await Wish.findOne({ wishId }).select("wishId createdBy").lean<{ wishId: string; createdBy: string } | null>();
  return wish;
}

export async function listGroupMessages(
  wishId: string,
  viewerUsername?: string | null
): Promise<GroupWishMessageView[]> {
  await connectToDatabase();
  const wish = await assertWishExists(wishId);
  if (!wish) return [];
  const owner = isWishOwner(wish, viewerUsername);
  const filter: Record<string, unknown> = owner
    ? { wishId }
    : { wishId, status: "approved" };
  const docs = await GroupWishMessageModel.find(filter).sort({ createdAt: 1 }).limit(100).lean();
  return docs.map((d) => ({
    id: d._id.toString(),
    authorLabel: d.authorLabel,
    text: d.text,
    status: d.status,
    createdAt: d.createdAt.toISOString(),
  }));
}

export async function addGroupMessage(input: {
  wishId: string;
  authorUserId?: string | null;
  authorLabel?: string | null;
  anonymous: boolean;
  text: string;
}): Promise<{ ok: boolean; message: string }> {
  await connectToDatabase();
  const wish = await assertWishExists(input.wishId);
  if (!wish) return { ok: false, message: "Wish not found." };

  const filtered = filterForFeature("wish", input.text);
  if (filtered.blocked) {
    return { ok: false, message: "Please remove that word and try again." };
  }
  const text = filtered.text.trim();
  if (!text) return { ok: false, message: "Please write a short message." };

  const authorLabel = input.anonymous || !input.authorUserId
    ? "Someone"
    : (input.authorLabel?.trim() || "Someone");

  await GroupWishMessageModel.create({
    wishId: input.wishId,
    authorUserId: input.anonymous ? null : (input.authorUserId ?? null),
    authorLabel: authorLabel.slice(0, 60),
    text: text.slice(0, 500),
    status: "pending",
  });
  return { ok: true, message: "Thank you. Your message is waiting for approval." };
}

export async function moderateGroupMessage(
  messageId: string,
  username: string,
  action: "approved" | "rejected"
): Promise<{ ok: boolean; message: string }> {
  await connectToDatabase();
  const message = await GroupWishMessageModel.findById(messageId).lean();
  if (!message) return { ok: false, message: "Message not found." };
  const wish = await assertWishExists(message.wishId);
  if (!wish || !isWishOwner(wish, username)) {
    return { ok: false, message: "Only the wish owner can approve messages." };
  }
  await GroupWishMessageModel.updateOne({ _id: messageId }, { $set: { status: action } });
  return { ok: true, message: action === "approved" ? "Message approved." : "Message removed." };
}
