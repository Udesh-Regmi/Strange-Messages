import mongoose, { Schema, Types } from "mongoose";

import { legacyCollections } from "@/config/naming";
import { threadReactionIds, threadTopicIds, type ThreadTopicId } from "@/config/threads";

export interface Thread {
  authorId: Types.ObjectId;
  /** Display name: nickname mode uses the member nickname/username; anonymous uses a per-thread random alias. */
  authorAlias: string;
  isAnonymous: boolean;
  title: string;
  body: string;
  topic: ThreadTopicId;
  locked: boolean;
  isHiddenByReports: boolean;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ThreadSchema = new Schema<Thread>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorAlias: { type: String, required: true },
    isAnonymous: { type: Boolean, default: false },
    title: { type: String, required: true },
    body: { type: String, required: true },
    topic: { type: String, enum: threadTopicIds, required: true },
    locked: { type: Boolean, default: false },
    isHiddenByReports: { type: Boolean, default: false },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: legacyCollections.threads }
);

ThreadSchema.index({ topic: 1, createdAt: -1 });
ThreadSchema.index({ topic: 1, lastActivityAt: -1 });
ThreadSchema.index({ lastActivityAt: -1 });
ThreadSchema.index({ authorId: 1, createdAt: -1 });

export const ThreadModel =
  (mongoose.models.Thread as mongoose.Model<Thread>) ||
  mongoose.model<Thread>("Thread", ThreadSchema);

export interface Reply {
  threadId: Types.ObjectId;
  authorId: Types.ObjectId;
  authorAlias: string;
  isAnonymous: boolean;
  body: string;
  /** One level of nesting: points at a top-level reply. */
  parentReplyId?: Types.ObjectId | null;
  isHiddenByReports: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ReplySchema = new Schema<Reply>(
  {
    threadId: { type: Schema.Types.ObjectId, ref: "Thread", required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorAlias: { type: String, required: true },
    isAnonymous: { type: Boolean, default: false },
    body: { type: String, required: true },
    parentReplyId: { type: Schema.Types.ObjectId, ref: "Reply", default: null },
    isHiddenByReports: { type: Boolean, default: false },
  },
  { timestamps: true, collection: legacyCollections.replies }
);

ReplySchema.index({ threadId: 1, createdAt: 1 });
ReplySchema.index({ threadId: 1, parentReplyId: 1, createdAt: 1 });

export const ReplyModel =
  (mongoose.models.Reply as mongoose.Model<Reply>) ||
  mongoose.model<Reply>("Reply", ReplySchema);

export type ReactionTargetType = "thread" | "reply" | "room_message";
export const reactionTargetTypes = ["thread", "reply", "room_message"] as const;

export interface Reaction {
  targetType: ReactionTargetType;
  targetId: string;
  userId: Types.ObjectId;
  reactionId: string;
  createdAt: Date;
}

const ReactionSchema = new Schema<Reaction>(
  {
    targetType: { type: String, enum: reactionTargetTypes, required: true },
    targetId: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reactionId: { type: String, enum: threadReactionIds, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: legacyCollections.reactions }
);

ReactionSchema.index(
  { targetType: 1, targetId: 1, userId: 1 },
  { unique: true }
);
ReactionSchema.index({ targetType: 1, targetId: 1, reactionId: 1 });

export const ReactionModel =
  (mongoose.models.Reaction as mongoose.Model<Reaction>) ||
  mongoose.model<Reaction>("Reaction", ReactionSchema);
