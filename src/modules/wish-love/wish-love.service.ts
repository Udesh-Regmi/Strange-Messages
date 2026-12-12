import { connectToDatabase } from "@/lib/database";
import { business } from "@/lib/metrics";
import Wish from "@/modules/wishes/wish.model";
import { WishLoveModel } from "./wish-love.model";

/**
 * Love = one per user per wish. `lovesCount` on the wish is kept in step
 * with $inc on every toggle; `npm run repair:loves` fixes any drift.
 * The owner only ever sees the count — never who loved.
 */

type WishRef = { _id: unknown; wishId: string; publicId?: string | null; lovesCount?: number };

async function resolveWish(id: string): Promise<WishRef | null> {
  const wish = await Wish.findOne({
    $or: [{ wishId: id }, { publicId: id }],
  })
    .select("_id wishId publicId lovesCount visibility isHiddenByReports")
    .lean<WishRef>();
  return wish ?? null;
}

export async function toggleLove(
  identifier: string,
  userId: string
): Promise<{ loved: boolean; lovesCount: number } | null> {
  await connectToDatabase();
  const wish = await resolveWish(identifier);
  if (!wish) return null;

  const wishDocId = String(wish._id);
  const existing = await WishLoveModel.findOne({ wishId: wish.wishId, userId }).lean();
  if (existing) {
    await WishLoveModel.deleteOne({ _id: existing._id });
    await Wish.updateOne(
      { _id: wish._id },
      [{ $set: { lovesCount: { $max: [0, { $subtract: [{ $ifNull: ["$lovesCount", 0] }, 1] }] } } }]
    );
    const fresh = await Wish.findById(wish._id).select("lovesCount").lean<{ lovesCount: number }>();
    return { loved: false, lovesCount: fresh?.lovesCount ?? 0 };
  }

  await WishLoveModel.create({ wishDocId, wishId: wish.wishId, userId });
  business.love();
  await Wish.updateOne({ _id: wish._id }, { $inc: { lovesCount: 1 } });
  const fresh = await Wish.findById(wish._id).select("lovesCount").lean<{ lovesCount: number }>();

  // Batched owner notification (no names, ever). Imported lazily to avoid cycles.
  try {
    const { queueLoveNotification } = await import("@/modules/notification/notification.service");
    await queueLoveNotification(wish.wishId, userId);
  } catch {
    // notification is best-effort; the love itself already saved
  }

  return { loved: true, lovesCount: fresh?.lovesCount ?? (wish.lovesCount ?? 0) + 1 };
}

/** Which of the given wish share-ids has this user loved? */
export async function lovedWishIdsFor(userId: string, wishIds: string[]): Promise<Set<string>> {
  if (!userId || wishIds.length === 0) return new Set();
  await connectToDatabase();
  const docs = await WishLoveModel.find({ userId, wishId: { $in: wishIds } })
    .select("wishId")
    .lean<{ wishId: string }[]>();
  return new Set(docs.map((d) => d.wishId));
}

/** Wish share-ids loved by a user, newest first (for "Loved by you"). */
export async function listLovedWishIds(
  userId: string,
  limit = 60
): Promise<{ wishId: string; createdAt: Date }[]> {
  await connectToDatabase();
  const docs = await WishLoveModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("wishId createdAt")
    .lean<{ wishId: string; createdAt: Date }[]>();
  return docs;
}

/** Recompute lovesCount from WishLove rows. Run via `npm run repair:loves`. */
export async function repairLoveCounts(): Promise<{ checked: number; fixed: number }> {
  await connectToDatabase();
  const wishes = await Wish.find({}).select("_id wishId lovesCount").lean<WishRef[]>();
  let fixed = 0;
  for (const wish of wishes) {
    const actual = await WishLoveModel.countDocuments({ wishId: wish.wishId });
    if ((wish.lovesCount ?? 0) !== actual) {
      await Wish.updateOne({ _id: wish._id }, { $set: { lovesCount: actual } });
      fixed += 1;
    }
  }
  return { checked: wishes.length, fixed };
}
