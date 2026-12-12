import { connectToDatabase } from "@/lib/database";
import { normalizeVisibility } from "@/lib/wish";
import Wish from "@/modules/wishes/wish.model";
import { ThreadModel } from "@/modules/threads/threads.model";
import { toVibeCardView } from "@/lib/vibe";
import type { VibeCardView } from "@/lib/vibe";
import type { AnyWishView } from "@/types/wish";
import { toOwnerView, toPublicView } from "@/modules/wishes/wish.presenter";
import { listLovedWishIds } from "@/modules/wish-love/wish-love.service";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import UserModel from "@/modules/user/user.model";
import { SavedItemModel, type SavedTargetType } from "./saved.model";

export async function toggleSaved(
  userId: string,
  targetType: SavedTargetType,
  targetId: string
): Promise<boolean> {
  await connectToDatabase();
  const existing = await SavedItemModel.findOne({ userId, targetType, targetId });
  if (existing) {
    await existing.deleteOne();
    return false;
  }
  await SavedItemModel.create({ userId, targetType, targetId });
  return true;
}

export async function getSavedIds(userId: string, targetType: SavedTargetType): Promise<string[]> {
  await connectToDatabase();
  const docs = await SavedItemModel.find({ userId, targetType }).select("targetId").lean();
  return docs.map((d) => d.targetId as string);
}

export type SavedResolved = {
  /** Presenter DTOs: owner view for own saved wishes, public view otherwise. */
  wishes: AnyWishView[];
  /** Public views of wishes this user loved ("Loved by you" tab). */
  lovedWishes: import("@/types/wish").PublicWishView[];
  threads: {
    id: string;
    title: string;
    topic: string;
    authorAlias: string;
    createdAt: string;
  }[];
  vibes: VibeCardView[];
};

export async function listSavedResolved(userId: string): Promise<SavedResolved> {
  await connectToDatabase();
  const items = await SavedItemModel.find({ userId }).sort({ createdAt: -1 }).lean();
  const byType = (type: SavedTargetType) =>
    items.filter((i) => i.targetType === type).map((i) => i.targetId as string);

  const lovedIds = (await listLovedWishIds(userId)).map((l) => l.wishId);
  const allWishIds = [...new Set([...byType("wish"), ...lovedIds])];

  const [wishDocs, threadDocs, vibeDocs] = await Promise.all([
    allWishIds.length
      ? Wish.find({
          $or: [{ wishId: { $in: allWishIds } }, { publicId: { $in: allWishIds } }],
        }).lean()
      : [],
    byType("thread").length
      ? ThreadModel.find({ _id: { $in: byType("thread") } }).lean()
      : [],
    byType("vibe").length
      ? VibeCardModel.find({
          username: { $in: byType("vibe") },
          visibility: "public",
          $or: [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }],
        }).lean()
      : [],
  ]);

  // Presenter audiences: own saved wishes → owner view; everyone else's →
  // public view (no names/relationship/share id). Private wishes of others
  // and report-hidden wishes never appear.
  const viewer = await UserModel.findById(userId).select("username").lean<{ username: string } | null>();
  const viewerUsername = viewer?.username ?? null;

  const byAnyId = new Map<string, (typeof wishDocs)[number]>();
  for (const doc of wishDocs) {
    byAnyId.set(doc.wishId, doc);
    if (doc.publicId) byAnyId.set(doc.publicId, doc);
  }

  const present = (doc: (typeof wishDocs)[number]): AnyWishView | null => {
    if (doc.isHiddenByReports) return null;
    if (doc.createdBy === viewerUsername) return toOwnerView(doc);
    if (normalizeVisibility(doc.visibility) === "private") return null;
    if (normalizeVisibility(doc.visibility) !== "community") return null;
    return toPublicView(doc);
  };

  const wishes: AnyWishView[] = byType("wish")
    .map((id) => byAnyId.get(id))
    .filter(Boolean)
    .map((doc) => present(doc!))
    .filter((v): v is AnyWishView => v !== null);

  const lovedWishes = lovedIds
    .map((id) => byAnyId.get(id))
    .filter(Boolean)
    .map((doc) => present(doc!))
    .filter((v) => v?.audience === "public")
    .map((v) => v as import("@/types/wish").PublicWishView)
    .filter(Boolean);

  const threadById = new Map(threadDocs.map((t) => [t._id.toString(), t]));
  const threads = byType("thread")
    .map((id) => threadById.get(id))
    .filter(Boolean)
    .map((thread) => ({
      id: thread!._id.toString(),
      title: thread!.title,
      topic: thread!.topic,
      authorAlias: thread!.authorAlias,
      createdAt: thread!.createdAt.toISOString(),
    }));

  const vibeByUsername = new Map(vibeDocs.map((v) => [v.username, v]));
  const vibes = byType("vibe")
    .map((id) => vibeByUsername.get(id))
    .filter(Boolean)
    .map((doc) => toVibeCardView(doc as unknown as Parameters<typeof toVibeCardView>[0]));

  return { wishes, lovedWishes, threads, vibes };
}
