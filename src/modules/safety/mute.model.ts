import mongoose, { Schema, Types } from "mongoose";

export const muteTargetTypes = ["user", "wish", "thread", "room", "connection"] as const;
export type MuteTargetType = (typeof muteTargetTypes)[number];

export interface Mute {
  userId: Types.ObjectId;
  targetType: MuteTargetType;
  targetId: string;
  expiresAt?: Date;
  createdAt: Date;
}

const MuteSchema = new Schema<Mute>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: muteTargetTypes, required: true },
    targetId: { type: String, required: true },
    expiresAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MuteSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
MuteSchema.index({ userId: 1, expiresAt: 1 });

export const MuteModel =
  (mongoose.models.Mute as mongoose.Model<Mute>) ||
  mongoose.model<Mute>("Mute", MuteSchema);
