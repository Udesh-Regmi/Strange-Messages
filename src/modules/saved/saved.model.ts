import mongoose, { Schema, Types } from "mongoose";

export const savedTargetTypes = ["wish", "thread", "vibe"] as const;
export type SavedTargetType = (typeof savedTargetTypes)[number];

export interface SavedItem {
  userId: Types.ObjectId;
  targetType: SavedTargetType;
  targetId: string;
  createdAt: Date;
}

const SavedItemSchema = new Schema<SavedItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: savedTargetTypes, required: true },
    targetId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SavedItemSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
SavedItemSchema.index({ userId: 1, createdAt: -1 });

export const SavedItemModel =
  (mongoose.models.SavedItem as mongoose.Model<SavedItem>) ||
  mongoose.model<SavedItem>("SavedItem", SavedItemSchema);
