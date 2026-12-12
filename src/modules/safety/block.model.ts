import mongoose, { Schema, Types } from "mongoose";

export interface Block {
  blockerId: Types.ObjectId;
  blockedId: Types.ObjectId;
  createdAt: Date;
}

const BlockSchema = new Schema<Block>(
  {
    blockerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    blockedId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

BlockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });
BlockSchema.index({ blockedId: 1, blockerId: 1 });

export const BlockModel =
  (mongoose.models.Block as mongoose.Model<Block>) ||
  mongoose.model<Block>("Block", BlockSchema);
