import mongoose, { Document, Schema } from "mongoose";

export const groupWishMessageStatuses = ["pending", "approved", "rejected"] as const;
export type GroupWishMessageStatus = (typeof groupWishMessageStatuses)[number];

export interface IGroupWishMessage extends Document {
  /** Share id of the wish (server-side only). */
  wishId: string;
  /** Null for anonymous contributions. */
  authorUserId?: string | null;
  /** Display label: username when named, "Someone" when anonymous. */
  authorLabel: string;
  text: string;
  status: GroupWishMessageStatus;
  createdAt: Date;
}

const GroupWishMessageSchema = new Schema<IGroupWishMessage>({
  wishId: { type: String, required: true },
  authorUserId: { type: String, default: null },
  authorLabel: { type: String, required: true, maxlength: 60 },
  text: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: groupWishMessageStatuses, default: "pending" },
  createdAt: { type: Date, default: Date.now },
});

GroupWishMessageSchema.index({ wishId: 1, status: 1, createdAt: 1 });

export const GroupWishMessageModel =
  mongoose.models.GroupWishMessage ||
  mongoose.model<IGroupWishMessage>("GroupWishMessage", GroupWishMessageSchema);
