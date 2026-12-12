import mongoose, { Schema, Types } from "mongoose";

export const connectionStatuses = [
  "pending",
  "active",
  "declined",
  "ended",
  "blocked",
] as const;
export type ConnectionStatus = (typeof connectionStatuses)[number];

export interface RevealState {
  levelA: number;
  levelB: number;
  proposedBy?: Types.ObjectId | null;
  proposedLevel?: number | null;
}

const RevealStateSchema = new Schema<RevealState>(
  {
    levelA: { type: Number, default: 0, min: 0, max: 2 },
    levelB: { type: Number, default: 0, min: 0, max: 2 },
    proposedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    proposedLevel: { type: Number, default: null, min: 0, max: 2 },
  },
  { _id: false }
);

export interface Connection {
  /** Sorted pair (userA < userB by string) so one pair has one document. */
  userA: Types.ObjectId;
  userB: Types.ObjectId;
  initiator: Types.ObjectId;
  status: ConnectionStatus;
  icebreakerId?: string;
  note?: string;
  reveal: RevealState;
  declinedAt?: Date;
  acceptedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConnectionSchema = new Schema<Connection>(
  {
    userA: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userB: { type: Schema.Types.ObjectId, ref: "User", required: true },
    initiator: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: connectionStatuses, default: "pending" },
    icebreakerId: { type: String },
    note: { type: String, maxlength: 300 },
    reveal: { type: RevealStateSchema, default: () => ({ levelA: 0, levelB: 0 }) },
    declinedAt: { type: Date },
    acceptedAt: { type: Date },
  },
  { timestamps: true }
);

ConnectionSchema.index({ userA: 1, userB: 1 }, { unique: true });
ConnectionSchema.index({ userA: 1, status: 1, createdAt: -1 });
ConnectionSchema.index({ userB: 1, status: 1, createdAt: -1 });
ConnectionSchema.index({ initiator: 1, status: 1, createdAt: -1 });

export const ConnectionModel =
  (mongoose.models.Connection as mongoose.Model<Connection>) ||
  mongoose.model<Connection>("Connection", ConnectionSchema);

/** Sorts a pair so userA < userB; the stored pair is always in this order. */
export function sortedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export interface Conversation {
  connectionId: Types.ObjectId;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<Conversation>(
  {
    connectionId: {
      type: Schema.Types.ObjectId,
      ref: "Connection",
      required: true,
      unique: true,
    },
    lastMessageAt: { type: Date },
  },
  { timestamps: true }
);

export const ConversationModel =
  (mongoose.models.Conversation as mongoose.Model<Conversation>) ||
  mongoose.model<Conversation>("Conversation", ConversationSchema);

export interface ChatMessage {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  text: string;
  readAt?: Date | null;
  deletedFor: Types.ObjectId[];
  deletedForAll: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<ChatMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    readAt: { type: Date, default: null },
    deletedFor: [{ type: Schema.Types.ObjectId, ref: "User" }],
    deletedForAll: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ChatMessageSchema.index({ conversationId: 1, createdAt: 1 });
ChatMessageSchema.index({ senderId: 1, readAt: 1 });

export const ChatMessageModel =
  (mongoose.models.ChatMessage as mongoose.Model<ChatMessage>) ||
  mongoose.model<ChatMessage>("ChatMessage", ChatMessageSchema);

/** One row per viewer+target per day, enforcing the daily suggestions cap. */
export interface SuggestionLog {
  viewerId: Types.ObjectId;
  targetId: Types.ObjectId;
  day: string;
  createdAt: Date;
}

const SuggestionLogSchema = new Schema<SuggestionLog>(
  {
    viewerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SuggestionLogSchema.index({ viewerId: 1, targetId: 1, day: 1 }, { unique: true });
SuggestionLogSchema.index({ viewerId: 1, day: 1 });

export const SuggestionLogModel =
  (mongoose.models.SuggestionLog as mongoose.Model<SuggestionLog>) ||
  mongoose.model<SuggestionLog>("SuggestionLog", SuggestionLogSchema);
