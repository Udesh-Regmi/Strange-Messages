import mongoose, { Schema, Types } from "mongoose";

/**
 * Nearby room messages expire via the TTL index on `expiresAt`.
 * Exact coordinates are never stored — rooms are keyed by coarse area ids
 * from config. `senderId` is private (select: false): it powers
 * block/mute/connect actions server-side and is stripped from responses
 * except as an opaque ref for starting a mutual-consent connection.
 */
export interface RoomMessage {
  roomId: string;
  senderId: Types.ObjectId;
  alias: string;
  colorSeed: number;
  text: string;
  flagged: boolean;
  expiresAt: Date;
  createdAt: Date;
}

const RoomMessageSchema = new Schema<RoomMessage>(
  {
    roomId: { type: String, required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true, select: false },
    alias: { type: String, required: true },
    colorSeed: { type: Number, required: true },
    text: { type: String, required: true },
    flagged: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RoomMessageSchema.index({ roomId: 1, createdAt: -1 });
RoomMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RoomMessageModel =
  (mongoose.models.RoomMessage as mongoose.Model<RoomMessage>) ||
  mongoose.model<RoomMessage>("RoomMessage", RoomMessageSchema);

export interface RoomPresence {
  roomId: string;
  userId: Types.ObjectId;
  alias: string;
  lastSeenAt: Date;
}

const RoomPresenceSchema = new Schema<RoomPresence>(
  {
    roomId: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    alias: { type: String, required: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RoomPresenceSchema.index({ roomId: 1, userId: 1 }, { unique: true });
RoomPresenceSchema.index({ roomId: 1, lastSeenAt: -1 });

export const RoomPresenceModel =
  (mongoose.models.RoomPresence as mongoose.Model<RoomPresence>) ||
  mongoose.model<RoomPresence>("RoomPresence", RoomPresenceSchema);
