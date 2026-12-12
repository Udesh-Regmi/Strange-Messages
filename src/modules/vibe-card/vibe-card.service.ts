import { z } from "zod";

import { areas } from "@/config/areas";
import { allInterests } from "@/config/interests";
import {
  isReservedUsername,
  vibeConfig,
  type VibeFieldKey,
} from "@/config/vibe";
import { connectToDatabase } from "@/lib/database";
import { toVibeCardView, type VibeCardRaw, type VibeCardView } from "@/lib/vibe";
import { VibeCardModel } from "./vibe-card.model";

const interestIds = new Set(allInterests.map((i) => i.id));
const areaIds = new Set(areas.map((a) => a.id));

export const vibeCardInputSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(vibeConfig.usernameMinLength)
    .max(vibeConfig.usernameMaxLength)
    .regex(vibeConfig.usernamePattern)
    .refine((v) => !isReservedUsername(v), "That username is reserved."),
  nickname: z.string().trim().max(vibeConfig.limits.nickname).optional(),
  ageRange: z.enum(vibeConfig.ageRanges).optional(),
  area: z
    .string()
    .trim()
    .refine((v) => !v || areaIds.has(v), "Pick an area from the list.")
    .optional(),
  favoriteSong: z.string().trim().max(vibeConfig.limits.favoriteSong).optional(),
  greenFlag: z.string().trim().max(vibeConfig.limits.greenFlag).optional(),
  promptId: z
    .enum(vibeConfig.prompts.map((p) => p.id) as unknown as [string, ...string[]])
    .optional(),
  promptAnswer: z.string().trim().max(vibeConfig.limits.promptAnswer).optional(),
  lookingFor: z
    .enum(vibeConfig.lookingForOptions.map((o) => o.id) as unknown as [string, ...string[]])
    .optional(),
  interests: z
    .array(z.string())
    .max(vibeConfig.maxInterests)
    .refine((arr) => arr.every((id) => interestIds.has(id)), "Pick interests from the list.")
    .default([]),
  photoUrl: z.string().trim().url().optional().or(z.literal("")),
  photoMode: z.enum(vibeConfig.photoModes).default("clear"),
  visibility: z.enum(["public", "private"]).default("public"),
  isAnonymous: z.boolean().default(false),
  fieldVisibility: z
    .record(z.string(), z.boolean())
    .optional()
    .transform((rec) => {
      const out: Partial<Record<VibeFieldKey, boolean>> = {};
      if (!rec) return out;
      for (const key of vibeConfig.fieldKeys) {
        if (typeof rec[key] === "boolean") out[key] = rec[key] as boolean;
      }
      return out;
    }),
});
export type VibeCardInput = z.infer<typeof vibeCardInputSchema>;

function toRaw(doc: Record<string, unknown>): VibeCardRaw {
  return {
    username: String(doc.username ?? ""),
    nickname: (doc.nickname as string) || undefined,
    ageRange: (doc.ageRange as string) || undefined,
    area: (doc.area as string) || undefined,
    favoriteSong: (doc.favoriteSong as string) || undefined,
    greenFlag: (doc.greenFlag as string) || undefined,
    promptId: (doc.promptId as string) || undefined,
    promptAnswer: (doc.promptAnswer as string) || undefined,
    lookingFor: (doc.lookingFor as string) || undefined,
    interests: (doc.interests as string[]) ?? [],
    photoUrl: (doc.photoUrl as string) || undefined,
    photoMode: (doc.photoMode as VibeCardRaw["photoMode"]) ?? "clear",
    visibility: (doc.visibility as "public" | "private") ?? "public",
    isAnonymous: Boolean(doc.isAnonymous),
    fieldVisibility: (doc.fieldVisibility as VibeCardRaw["fieldVisibility"]) ?? {},
    moderationStatus: doc.moderationStatus as VibeCardRaw["moderationStatus"],
  };
}

export async function getRawVibeCardByUserId(userId: string): Promise<VibeCardRaw | null> {
  await connectToDatabase();
  const doc = await VibeCardModel.findOne({ userId }).lean();
  return doc ? toRaw(doc as unknown as Record<string, unknown>) : null;
}

export async function isUsernameAvailable(
  username: string,
  excludeUserId?: string
): Promise<boolean> {
  const normalized = username.trim().toLowerCase();
  if (
    normalized.length < vibeConfig.usernameMinLength ||
    normalized.length > vibeConfig.usernameMaxLength ||
    !vibeConfig.usernamePattern.test(normalized) ||
    isReservedUsername(normalized)
  ) {
    return false;
  }
  await connectToDatabase();
  const existing = await VibeCardModel.findOne({ username: normalized })
    .select("_id userId")
    .lean<{ userId: { toString(): string } } | null>();
  if (!existing) return true;
  return Boolean(excludeUserId) && existing.userId.toString() === excludeUserId;
}

export async function upsertVibeCard(
  userId: string,
  input: VibeCardInput
): Promise<VibeCardRaw> {
  await connectToDatabase();
  if (!(await isUsernameAvailable(input.username, userId))) {
    throw new Error("That username is taken.");
  }
  const doc = await VibeCardModel.findOneAndUpdate(
    { userId },
    // Every save goes back to admin review before the public can see it.
    { $set: { userId, ...input, photoUrl: input.photoUrl || undefined, moderationStatus: "pending" } },
    { upsert: true, returnDocument: "after" }
  );
  return toRaw(doc.toObject() as unknown as Record<string, unknown>);
}

/** Public view: gated fields only. Returns null for private cards viewed by non-owners. */
export async function getPublicVibeCard(
  username: string,
  viewerUserId?: string | null
): Promise<VibeCardView | null> {
  await connectToDatabase();
  const doc = await VibeCardModel.findOne({
    username: username.trim().toLowerCase(),
  }).lean();
  if (!doc) return null;
  const raw = toRaw(doc as unknown as Record<string, unknown>);
  const isOwner = Boolean(viewerUserId) && doc.userId.toString() === viewerUserId;
  if (raw.visibility === "private" && !isOwner) return null;
  if (!isOwner && raw.moderationStatus && raw.moderationStatus !== "approved") return null;
  return toVibeCardView(raw);
}

export async function getVibeCardOwnerId(username: string): Promise<string | null> {
  await connectToDatabase();
  const doc = await VibeCardModel.findOne({ username: username.trim().toLowerCase() })
    .select("userId")
    .lean<{ userId: { toString(): string } } | null>();
  return doc?.userId.toString() ?? null;
}

export type VibeModerationStatus = "pending" | "approved" | "rejected";

/** Admin queue: cards in the given moderation state (legacy missing = approved). */
export async function listVibeCardsByModeration(status: VibeModerationStatus) {
  await connectToDatabase();
  const filter: Record<string, unknown> =
    status === "approved"
      ? { $or: [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }] }
      : { moderationStatus: status };
  const docs = await VibeCardModel.find(filter as never).sort({ updatedAt: -1 }).limit(100).lean();
  return docs.map((doc) => ({
    id: String((doc as { _id: unknown })._id),
    userId: String(doc.userId),
    ...toRaw(doc as unknown as Record<string, unknown>),
    createdAt: (doc as { createdAt?: Date }).createdAt?.toISOString() ?? null,
    updatedAt: (doc as { updatedAt?: Date }).updatedAt?.toISOString() ?? null,
  }));
}

export async function setVibeModeration(
  cardId: string,
  status: VibeModerationStatus,
  adminUserId: string,
): Promise<boolean> {
  await connectToDatabase();
  const result = await VibeCardModel.updateOne(
    { _id: cardId },
    { $set: { moderationStatus: status, reviewedBy: adminUserId, reviewedAt: new Date() } },
  );
  return result.matchedCount > 0;
}
