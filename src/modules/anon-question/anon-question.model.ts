import mongoose, { Schema, Types } from "mongoose";

export const anonQuestionStatuses = ["pending", "answered", "ignored", "deleted"] as const;
export type AnonQuestionStatus = (typeof anonQuestionStatuses)[number];

/**
 * Sender identity is stored privately (select: false) for abuse handling
 * only. It is never selected into inbox/profile responses and never shown
 * in the UI. Blocking works through an action endpoint that reads it
 * server-side.
 */
export interface AnonQuestion {
  toUserId: Types.ObjectId;
  fromUserId?: Types.ObjectId | null;
  text: string;
  answer?: string;
  answeredAt?: Date;
  isPublic: boolean;
  status: AnonQuestionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const AnonQuestionSchema = new Schema<AnonQuestion>(
  {
    toUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fromUserId: { type: Schema.Types.ObjectId, ref: "User", select: false, default: null },
    text: { type: String, required: true },
    answer: { type: String },
    answeredAt: { type: Date },
    isPublic: { type: Boolean, default: false },
    status: { type: String, enum: anonQuestionStatuses, default: "pending" },
  },
  { timestamps: true }
);

AnonQuestionSchema.index({ toUserId: 1, status: 1, createdAt: -1 });
AnonQuestionSchema.index({ toUserId: 1, isPublic: 1, answeredAt: -1 });

export const AnonQuestionModel =
  (mongoose.models.AnonQuestion as mongoose.Model<AnonQuestion>) ||
  mongoose.model<AnonQuestion>("AnonQuestion", AnonQuestionSchema);
