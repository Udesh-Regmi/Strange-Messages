import { connectToDatabase } from "@/lib/database";
import UserModel from "@/modules/user/user.model";
import { NotificationModel, type NotificationType } from "./notification.model";

export type NotificationPrefKey = "questions" | "replies" | "connections";

const typeToPref: Record<NotificationType, NotificationPrefKey> = {
  question: "questions",
  answer: "questions",
  thread_reply: "replies",
  wish_reply: "replies",
  wish_delivered: "replies",
  wish_loved: "replies",
  wish_reminder: "replies",
  connection_request: "connections",
  connection_accepted: "connections",
  reveal_proposal: "connections",
};

export type NotificationPrefs = Partial<Record<NotificationPrefKey, boolean>>;

/**
 * Creates an in-app notification unless the user turned that category off.
 * Never throws — notifications must not break the flow that triggered them.
 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  link?: string
): Promise<void> {
  try {
    await connectToDatabase();
    const user = await UserModel.findById(userId)
      .select("notificationPrefs")
      .lean<{ notificationPrefs?: NotificationPrefs }>();
    const prefs = user?.notificationPrefs ?? {};
    if (prefs[typeToPref[type]] === false) return;
    await NotificationModel.create({ userId, type, link });
  } catch (error) {
    console.error("[notifications] create failed", error);
  }
}

export async function listNotifications(userId: string, limit = 50) {
  await connectToDatabase();
  const docs = await NotificationModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, 100))
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    type: doc.type,
    link: doc.link ?? null,
    count: doc.count ?? 1,
    readAt: doc.readAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
  }));
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  await connectToDatabase();
  return NotificationModel.countDocuments({ userId, readAt: null });
}

/**
 * Batched love notification: repeated loves on the same wish increment one
 * unread notification ("Your wish got N new loves") instead of spamming.
 * Stores counts only — never who loved.
 */
export async function queueLoveNotification(wishId: string, loverUserId: string): Promise<void> {
  try {
    await connectToDatabase();
    const { default: WishModel } = await import("@/modules/wishes/wish.model");
    const wish = await WishModel.findOne({ wishId })
      .select("createdBy")
      .lean<{ createdBy: string } | null>();
    if (!wish?.createdBy) return;
    const owner = await UserModel.findOne({ username: wish.createdBy })
      .select("_id")
      .lean<{ _id: unknown } | null>();
    if (!owner) return;
    const ownerId = String(owner._id);
    if (ownerId === loverUserId) return; // loving your own wish stays quiet

    const link = `/wish/${wishId}`;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await NotificationModel.findOneAndUpdate(
      { userId: ownerId, type: "wish_loved", link, readAt: null, createdAt: { $gte: since } },
      { $inc: { count: 1 } },
      { returnDocument: "after" }
    ).lean();
    if (!existing) {
      await createNotification(ownerId, "wish_loved", link);
    }
  } catch (error) {
    console.error("[notifications] love notification failed", error);
  }
}

/**
 * Yearly reminder (Phase F5): when a wish with yearlyReminder enabled is
 * within 7 days of its anniversary, drop one reminder notification.
 * Deduped: at most one unread reminder per wish.
 */
export async function maybeCreateYearlyReminders(userId: string): Promise<void> {
  try {
    await connectToDatabase();
    const user = await UserModel.findById(userId).select("username").lean<{ username: string } | null>();
    if (!user?.username) return;
    const { default: WishModel } = await import("@/modules/wishes/wish.model");
    const wishes = await WishModel.find({ createdBy: user.username, yearlyReminder: true })
      .select("wishId createdAt")
      .lean<{ wishId: string; createdAt: Date }[]>();
    const now = new Date();
    for (const wish of wishes) {
      const created = new Date(wish.createdAt);
      const anniversary = new Date(now.getFullYear(), created.getMonth(), created.getDate());
      if (anniversary < now) anniversary.setFullYear(anniversary.getFullYear() + 1);
      const daysUntil = Math.ceil((anniversary.getTime() - now.getTime()) / 86_400_000);
      if (daysUntil < 0 || daysUntil > 7) continue;
      const link = `/wish/${wish.wishId}`;
      const existing = await NotificationModel.findOne({ userId, type: "wish_reminder", link, readAt: null }).lean();
      if (!existing) await createNotification(userId, "wish_reminder", link);
    }
  } catch {
    // best-effort
  }
}

export async function markNotificationRead(userId: string, notificationId?: string) {
  await connectToDatabase();
  if (notificationId) {
    await NotificationModel.updateOne(
      { _id: notificationId, userId },
      { $set: { readAt: new Date() } }
    );
  } else {
    await NotificationModel.updateMany(
      { userId, readAt: null },
      { $set: { readAt: new Date() } }
    );
  }
}
