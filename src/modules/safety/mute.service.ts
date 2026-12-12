import { connectToDatabase } from "@/lib/database";
import { MuteModel, type MuteTargetType } from "./mute.model";

/** Muting hides content for this user only; the other side is never told. */
export async function muteTarget(
  userId: string,
  targetType: MuteTargetType,
  targetId: string,
  expiresAt?: Date | null
) {
  await connectToDatabase();
  await MuteModel.updateOne(
    { userId, targetType, targetId },
    { $set: { userId, targetType, targetId, expiresAt: expiresAt ?? undefined } },
    { upsert: true }
  );
}

export async function unmuteTarget(
  userId: string,
  targetType: MuteTargetType,
  targetId: string
) {
  await connectToDatabase();
  await MuteModel.deleteOne({ userId, targetType, targetId });
}

export async function isMuted(
  userId: string,
  targetType: MuteTargetType,
  targetId: string
): Promise<boolean> {
  await connectToDatabase();
  const doc = await MuteModel.findOne({ userId, targetType, targetId }).lean();
  if (!doc) return false;
  return !doc.expiresAt || doc.expiresAt.getTime() > Date.now();
}

export async function getActiveMutesFor(userId: string) {
  await connectToDatabase();
  const now = new Date();
  const docs = await MuteModel.find({
    userId,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: now } }],
  })
    .sort({ createdAt: -1 })
    .lean();
  return docs.map((doc) => ({
    targetType: doc.targetType,
    targetId: doc.targetId,
    expiresAt: doc.expiresAt ?? null,
    createdAt: doc.createdAt,
  }));
}

export async function getMutedTargetIdsFor(
  userId: string,
  targetType: MuteTargetType
): Promise<string[]> {
  const mutes = await getActiveMutesFor(userId);
  return mutes.filter((m) => m.targetType === targetType).map((m) => m.targetId);
}
