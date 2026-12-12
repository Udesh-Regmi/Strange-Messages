import { connectToDatabase } from "@/lib/database";
import { BlockModel } from "./block.model";

function sameId(a: string, b: string): boolean {
  return a.toString() === b.toString();
}

/**
 * Blocking is symmetric for visibility: if either side blocked the other,
 * neither sees the other anywhere (feed, picks, threads, chat, rooms).
 * Closing an open chat is handled by chat/connection code checking this
 * helper before rendering or sending (Phase 8); the block record created
 * here is the single source of truth it checks.
 */
export async function isBlockedEitherWay(a: string, b: string): Promise<boolean> {
  if (!a || !b || sameId(a, b)) return false;
  await connectToDatabase();
  const found = await BlockModel.exists({
    $or: [
      { blockerId: a, blockedId: b },
      { blockerId: b, blockedId: a },
    ],
  });
  return Boolean(found);
}

export async function blockUser(blockerId: string, blockedId: string) {
  if (sameId(blockerId, blockedId)) {
    throw new Error("You cannot block yourself.");
  }
  await connectToDatabase();
  await BlockModel.updateOne(
    { blockerId, blockedId },
    { $setOnInsert: { blockerId, blockedId } },
    { upsert: true }
  );
}

export async function unblockUser(blockerId: string, blockedId: string) {
  await connectToDatabase();
  await BlockModel.deleteOne({ blockerId, blockedId });
}

/** Ids this user blocked (directional — for the blocked list UI). */
export async function getBlockedIdsFor(userId: string): Promise<string[]> {
  await connectToDatabase();
  const docs = await BlockModel.find({ blockerId: userId })
    .select("blockedId")
    .lean<{ blockedId: { toString(): string } }[]>();
  return docs.map((d) => d.blockedId.toString());
}

/** Union of both directions — the id set social surfaces must hide. */
export async function getHiddenUserIdsFor(userId: string): Promise<string[]> {
  await connectToDatabase();
  const docs = await BlockModel.find({
    $or: [
      { blockerId: userId },
      { blockedId: userId },
    ],
  })
    .select("blockerId blockedId")
    .lean<{ blockerId: { toString(): string }; blockedId: { toString(): string } }[]>();
  const ids = new Set<string>();
  for (const doc of docs) {
    ids.add(doc.blockerId.toString());
    ids.add(doc.blockedId.toString());
  }
  ids.delete(userId.toString());
  return [...ids];
}

export async function getBlockedListFor(userId: string) {
  await connectToDatabase();
  const docs = await BlockModel.find({ blockerId: userId })
    .sort({ createdAt: -1 })
    .lean();
  return docs.map((doc) => ({
    blockedId: doc.blockedId.toString(),
    createdAt: doc.createdAt,
  }));
}
