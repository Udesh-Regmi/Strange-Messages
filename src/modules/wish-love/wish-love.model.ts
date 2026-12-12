import mongoose, { Document, Schema } from "mongoose";

export interface IWishLove extends Document {
  /** Internal wish document id as string (Wish._id). */
  wishDocId: string;
  /** Share id kept for lookups provided the lookup is server-side only. */
  wishId: string;
  userId: string;
  createdAt: Date;
}

const WishLoveSchema = new Schema<IWishLove>({
  wishDocId: { type: String, required: true, index: true },
  wishId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

WishLoveSchema.index({ wishId: 1, userId: 1 }, { unique: true });
WishLoveSchema.index({ userId: 1, createdAt: -1 });

export const WishLoveModel =
  mongoose.models.WishLove || mongoose.model<IWishLove>("WishLove", WishLoveSchema);
