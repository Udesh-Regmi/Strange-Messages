import mongoose, { Schema, Types } from "mongoose";

/** Private thank-you sent back from a wish page. Sender id is private. */
export interface WishReply {
  wishId: string;
  toUserId: Types.ObjectId;
  fromUserId?: Types.ObjectId | null;
  text: string;
  createdAt: Date;
}

const WishReplySchema = new Schema<WishReply>(
  {
    wishId: { type: String, required: true },
    toUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fromUserId: { type: Schema.Types.ObjectId, ref: "User", select: false, default: null },
    text: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

WishReplySchema.index({ toUserId: 1, createdAt: -1 });
WishReplySchema.index({ wishId: 1, createdAt: -1 });

export const WishReplyModel =
  (mongoose.models.WishReply as mongoose.Model<WishReply>) ||
  mongoose.model<WishReply>("WishReply", WishReplySchema);
