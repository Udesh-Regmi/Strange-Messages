import mongoose, { Schema, Types } from "mongoose";

import {
  vibeConfig,
  type VibeAgeRange,
  type VibeFieldKey,
  type VibeLookingFor,
  type VibePhotoMode,
  type VibePromptId,
} from "@/config/vibe";

/**
 * Vibe Card — deliberately excludes sensitive attributes (caste, gotra,
 * religion, salary, skin tone, exact address, phone, visa status).
 * Those fields must never be added here.
 */
export interface VibeCard {
  userId: Types.ObjectId;
  username: string;
  nickname?: string;
  ageRange?: VibeAgeRange;
  area?: string;
  favoriteSong?: string;
  greenFlag?: string;
  promptId?: VibePromptId;
  promptAnswer?: string;
  lookingFor?: VibeLookingFor;
  interests: string[];
  photoUrl?: string;
  photoMode: VibePhotoMode;
  /** "public" shows on /u/[username]; "private" is owner-only. */
  visibility: "public" | "private";
  /** When true, the card hides the @username entirely (nickname/“Anonymous” only). */
  isAnonymous: boolean;
  fieldVisibility: Partial<Record<VibeFieldKey, boolean>>;
  /** Admin moderation: cards stay hidden from the public until approved. Missing = legacy approved. */
  moderationStatus?: "pending" | "approved" | "rejected";
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const VibeCardSchema = new Schema<VibeCard>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        vibeConfig.usernamePattern,
        "Username may only use lowercase letters, numbers and underscores.",
      ],
    },
    nickname: { type: String, trim: true, maxlength: vibeConfig.limits.nickname },
    ageRange: { type: String, enum: vibeConfig.ageRanges },
    area: { type: String, trim: true },
    favoriteSong: { type: String, trim: true, maxlength: vibeConfig.limits.favoriteSong },
    greenFlag: { type: String, trim: true, maxlength: vibeConfig.limits.greenFlag },
    promptId: {
      type: String,
      enum: vibeConfig.prompts.map((p) => p.id) as unknown as string[],
    },
    promptAnswer: { type: String, trim: true, maxlength: vibeConfig.limits.promptAnswer },
    lookingFor: {
      type: String,
      enum: vibeConfig.lookingForOptions.map((o) => o.id) as unknown as string[],
    },
    interests: { type: [String], default: [] },
    photoUrl: { type: String },
    photoMode: { type: String, enum: vibeConfig.photoModes, default: "clear" },
    visibility: { type: String, enum: ["public", "private"], default: "public" },
    isAnonymous: { type: Boolean, default: false },
    fieldVisibility: { type: Schema.Types.Mixed, default: {} },
    moderationStatus: { type: String, enum: ["pending", "approved", "rejected"] },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

VibeCardSchema.index({ visibility: 1, createdAt: -1 });
VibeCardSchema.index({ moderationStatus: 1, updatedAt: -1 });

export const VibeCardModel =
  (mongoose.models.VibeCard as mongoose.Model<VibeCard>) ||
  mongoose.model<VibeCard>("VibeCard", VibeCardSchema);
