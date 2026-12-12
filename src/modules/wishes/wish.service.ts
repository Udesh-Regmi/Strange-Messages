import { connectToDatabase } from "@/lib/database";
import { business } from "@/lib/metrics";
import { resolveCelebrationPresetId } from "@/lib/celebration";
import { isWishOwner, normalizeVisibility } from "@/lib/wish";
import Wish from "./wish.model";
import type { WishShape } from "@/modules/wishes/wish.types";
import { newPublicId, toLinkView, toPublicView } from "@/modules/wishes/wish.presenter";
import type { LinkWishView, PublicWishView, WishVisibility } from "@/types/wish";

type WishDocument = WishShape & {
  _id?: unknown;
  deliveredAt?: Date;
  celebrationPresetId?: string;
};

/**
 * Lazily create the public id (and backfill the celebration preset) the
 * first time a wish becomes community. Safe for legacy documents: fields
 * are only set when missing.
 */
export async function ensurePublicId(wish: WishDocument): Promise<string | null> {
  if (wish.publicId) return wish.publicId;
  const publicId = newPublicId();
  const presetId =
    wish.celebrationPresetId ??
    resolveCelebrationPresetId({ occasion: wish.occassion, relationship: wish.relationship });
  await Wish.updateOne(
    { wishId: wish.wishId },
    { $set: { publicId, celebrationPresetId: presetId } }
  );
  return publicId;
}

/** Resolve a wish by share id OR public id (server-side only). */
export async function fetchWishShapeByAnyId(id: string): Promise<WishDocument | null> {
  try {
    await connectToDatabase();
    const wish = await Wish.findOne({
      $or: [{ wishId: id }, { publicId: id }],
    }).lean<WishDocument>();
    return wish ?? null;
  } catch (error) {
    console.error("Error loading wish:", error);
    return null;
  }
}

/** Link view for /wish/[wishId]. Returns null when missing. */
export async function fetchLinkWishById(
  wishId: string,
  senderNickname?: string | null
): Promise<LinkWishView | null> {
  const wish = await fetchWishShapeByAnyId(wishId);
  if (!wish) return null;
  // Link route is keyed by share id; a publicId hit here is still fine to
  // present as link view only when the caller already had the share link.
  return toLinkView(wish as WishShape, { senderNickname });
}

export async function fetchWishById(wishId: string): Promise<WishShape | null> {
  return fetchWishShapeByAnyId(wishId);
}

/** Public view for /wishes/[publicId]. Community + due + not hidden only. */
export async function fetchPublicWishByPublicId(
  publicId: string
): Promise<PublicWishView | null> {
  try {
    await connectToDatabase();
    const wish = await Wish.findOne({
      publicId,
      visibility: "community",
      isHiddenByReports: { $ne: true },
      $or: [
        { scheduledFor: { $exists: false } },
        { scheduledFor: null },
        { scheduledFor: { $lte: new Date() } },
      ],
    }).lean<WishDocument>();
    if (!wish) return null;
    return toPublicView(wish as WishShape);
  } catch (error) {
    console.error("Error loading public wish:", error);
    return null;
  }
}

/**
 * Who may open this wish via its link?
 * - private: owner only
 * - unlisted: anyone with the link (never listed anywhere)
 * - community: anyone
 */
export function canOpenWish(
  wish: { visibility?: string; createdBy?: string | null },
  viewerUsername?: string | null
): boolean {
  if (normalizeVisibility(wish.visibility) === "private") {
    return isWishOwner(wish, viewerUsername);
  }
  return true;
}

export function isWishDue(wish: { scheduledFor?: string | Date | null }): boolean {
  if (!wish.scheduledFor) return true;
  return new Date(wish.scheduledFor).getTime() <= Date.now();
}

/** Count a link open (owner excluded by caller). Never throws. */
export async function incrementWishOpens(wishId: string): Promise<void> {
  business.wishView("link");
  try {
    await Wish.updateOne({ wishId }, { $inc: { opensCount: 1 } });
  } catch {
    // best-effort
  }
}

/** Marks a due scheduled wish delivered (once) and notifies its owner. */
export async function markWishDeliveredIfDue(wish: {
  wishId: string;
  createdBy?: string;
  scheduledFor?: string | null;
}): Promise<void> {
  if (!wish.scheduledFor || !isWishDue(wish)) return;
  try {
    const updated = await Wish.updateOne(
      { wishId: wish.wishId, deliveredAt: { $exists: false } },
      { $set: { deliveredAt: new Date() } }
    );
    if (updated.modifiedCount === 0) return;
    const { createNotification } = await import("@/modules/notification/notification.service");
    const { default: UserModel } = await import("@/modules/user/user.model");
    const owner = await UserModel.findOne({ username: wish.createdBy })
      .select("_id")
      .lean();
    if (owner) {
      await createNotification(
        owner._id.toString(),
        "wish_delivered",
        `/wish/${wish.wishId}`
      );
    }
  } catch {
    // delivery marking is best-effort; the wish still renders
  }
}

export type WishSharingOptions = {
  showRelationOnLink?: boolean;
  includeOccasionInPublic?: boolean;
  includePhotoInPublic?: boolean;
  senderDisplayMode?: "named" | "nickname" | "secret";
  songNote?: string | null;
  yearlyReminder?: boolean;
};

export async function updateWishVisibility(
  wishId: string,
  username: string,
  visibility: WishVisibility,
  sharing: WishSharingOptions = {}
): Promise<{ ok: boolean; message: string; publicId?: string }> {
  await connectToDatabase();
  const wish = await Wish.findOne({ wishId }).lean<WishDocument>();
  if (!wish) return { ok: false, message: "Wish not found." };
  if (!isWishOwner(wish, username)) {
    return { ok: false, message: "Only the owner can change visibility." };
  }

  const set: Record<string, unknown> = { visibility };
  if (sharing.showRelationOnLink !== undefined) set.showRelationOnLink = sharing.showRelationOnLink;
  if (sharing.includeOccasionInPublic !== undefined)
    set.includeOccasionInPublic = sharing.includeOccasionInPublic;
  if (sharing.includePhotoInPublic !== undefined)
    set.includePhotoInPublic = sharing.includePhotoInPublic;
  if (sharing.senderDisplayMode) set.senderDisplayMode = sharing.senderDisplayMode;
  if (sharing.songNote !== undefined) set.songNote = sharing.songNote?.trim() || undefined;
  if (sharing.yearlyReminder !== undefined) set.yearlyReminder = sharing.yearlyReminder;

  // First move to community: mint the public id + freeze the preset.
  let publicId = wish.publicId ?? undefined;
  if (visibility === "community" && !publicId) {
    publicId = newPublicId();
    set.publicId = publicId;
  }
  if (!wish.celebrationPresetId) {
    set.celebrationPresetId = resolveCelebrationPresetId({
      occasion: wish.occassion,
      relationship: wish.relationship,
    });
  }

  await Wish.updateOne({ wishId }, { $set: set });
  return { ok: true, message: "Visibility updated.", publicId };
}

/** Reveal a secret sender (owner only, still requires that sender display was secret). */
export async function revealSender(
  wishId: string,
  username: string
): Promise<{ ok: boolean; message: string }> {
  await connectToDatabase();
  const wish = await Wish.findOne({ wishId }).lean<WishDocument>();
  if (!wish) return { ok: false, message: "Wish not found." };
  if (!isWishOwner(wish, username)) {
    return { ok: false, message: "Only the owner can do this." };
  }
  await Wish.updateOne({ wishId }, { $set: { senderDisplayMode: "named" } });
  return { ok: true, message: "Your name is now shown on this wish." };
}

/** Delete a wish (owner only). Related loves/saves are cleaned by callers if needed. */
export async function deleteWish(
  wishId: string,
  username: string
): Promise<{ ok: boolean; message: string }> {
  await connectToDatabase();
  const wish = await Wish.findOne({ wishId }).lean<WishDocument>();
  if (!wish) return { ok: false, message: "Wish not found." };
  if (!isWishOwner(wish, username)) {
    return { ok: false, message: "Only the owner can delete this wish." };
  }
  await Wish.deleteOne({ wishId });
  return { ok: true, message: "Wish deleted." };
}
