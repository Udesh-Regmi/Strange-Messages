import type { Types } from "mongoose";
import { business } from "@/lib/metrics";
import { z } from "zod";

import {
  threadConfig,
  threadReactionIds,
  threadTopicIds,
  randomAlias,
  type ThreadTopicId,
} from "@/config/threads";
import { connectToDatabase } from "@/lib/database";
import { getHiddenUserIdsFor } from "@/modules/safety/block.service";
import { getMutedTargetIdsFor } from "@/modules/safety/mute.service";
import { createNotification } from "@/modules/notification/notification.service";
import { filterForFeature } from "@/modules/safety/word-filter.service";
import UserModel from "@/modules/user/user.model";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import {
  ReactionModel,
  ReplyModel,
  ThreadModel,
  type ReactionTargetType,
} from "./threads.model";

export class ThreadError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const createThreadSchema = z.object({
  title: z.string().trim().min(3).max(threadConfig.limits.title),
  body: z.string().trim().min(1).max(threadConfig.limits.body),
  topic: z.enum(threadTopicIds),
  postAsAnonymous: z.boolean().default(false),
});
export type CreateThreadInput = z.infer<typeof createThreadSchema>;

export const createReplySchema = z.object({
  body: z.string().trim().min(1).max(threadConfig.limits.reply),
  parentReplyId: z.string().optional(),
  postAsAnonymous: z.boolean().default(false),
});
export type CreateReplyInput = z.infer<typeof createReplySchema>;

export type ReactionSummary = {
  targetType: ReactionTargetType;
  targetId: string;
  reactionId: string;
  count: number;
  mine: boolean;
};

export type ThreadView = {
  id: string;
  title: string;
  body: string;
  topic: ThreadTopicId;
  authorId: string;
  authorAlias: string;
  isAnonymous: boolean;
  locked: boolean;
  replyCount: number;
  createdAt: string;
  lastActivityAt: string;
};

export type ReplyView = {
  id: string;
  threadId: string;
  body: string;
  authorId: string;
  authorAlias: string;
  isAnonymous: boolean;
  parentReplyId: string | null;
  createdAt: string;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function nicknameFor(userId: string): Promise<string> {
  const [vibe, user] = await Promise.all([
    VibeCardModel.findOne({ userId }).select("nickname username").lean(),
    UserModel.findById(userId).select("username").lean(),
  ]);
  return (vibe?.nickname as string) || (vibe?.username as string) || user?.username || "Someone";
}

async function assertLinksAllowed(userId: string, texts: string[]) {
  const hasLink = texts.some((t) => /(https?:\/\/|www\.)[^\s]+/i.test(t));
  if (!hasLink) return;
  const user = await UserModel.findById(userId).select("createdAt").lean();
  const accountAgeDays = user?.createdAt
    ? (Date.now() - new Date(user.createdAt).getTime()) / 86400000
    : 999;
  if (accountAgeDays < threadConfig.newAccountNoLinksDays) {
    throw new ThreadError(
      "New accounts cannot post links yet. Please remove the link and try again.",
      400
    );
  }
}

export async function reactionSummaries(
  targets: { targetType: ReactionTargetType; targetId: string }[],
  viewerId?: string | null
): Promise<ReactionSummary[]> {
  if (targets.length === 0) return [];
  const docs = await ReactionModel.find({
    $or: targets.map((t) => ({ targetType: t.targetType, targetId: t.targetId })),
  }).lean();
  const counts = new Map<string, ReactionSummary>();
  for (const doc of docs) {
    const key = `${doc.targetType}:${doc.targetId}:${doc.reactionId}`;
    const existing = counts.get(key);
    const mine = Boolean(viewerId) && doc.userId.toString() === viewerId;
    if (existing) {
      existing.count += 1;
      existing.mine = existing.mine || mine;
    } else {
      counts.set(key, {
        targetType: doc.targetType,
        targetId: doc.targetId,
        reactionId: doc.reactionId,
        count: 1,
        mine,
      });
    }
  }
  return [...counts.values()];
}

export async function listThreads(input: {
  topic?: string;
  query?: string;
  sort?: "new" | "active";
  viewerId?: string | null;
  limit?: number;
}): Promise<ThreadView[]> {
  await connectToDatabase();
  const filter: Record<string, unknown> = { isHiddenByReports: { $ne: true } };
  if (input.topic && (threadTopicIds as readonly string[]).includes(input.topic)) {
    filter.topic = input.topic;
  }
  if (input.query?.trim()) {
    const rx = new RegExp(escapeRegExp(input.query.trim()), "i");
    filter.$or = [{ title: rx }, { body: rx }];
  }
  if (input.viewerId) {
    const [hiddenIds, mutedThreads] = await Promise.all([
      getHiddenUserIdsFor(input.viewerId),
      getMutedTargetIdsFor(input.viewerId, "thread"),
    ]);
    if (hiddenIds.length > 0) filter.authorId = { $nin: hiddenIds };
    if (mutedThreads.length > 0) filter._id = { $nin: mutedThreads };
  }

  const sort: Record<string, 1 | -1> =
    input.sort === "active" ? { lastActivityAt: -1 } : { createdAt: -1 };
  const docs = await ThreadModel.find(filter)
    .sort(sort)
    .limit(Math.min(input.limit ?? 50, 100))
    .lean();

  const replyCounts = await ReplyModel.aggregate([
    { $match: { threadId: { $in: docs.map((d) => d._id) }, isHiddenByReports: { $ne: true } } },
    { $group: { _id: "$threadId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(
    replyCounts.map((r: { _id: { toString(): string }; count: number }) => [
      r._id.toString(),
      r.count,
    ])
  );

  return docs.map((doc) => ({
    id: doc._id.toString(),
    title: doc.title,
    body: doc.body,
    topic: doc.topic,
    authorId: doc.authorId.toString(),
    authorAlias: doc.authorAlias,
    isAnonymous: doc.isAnonymous,
    locked: doc.locked,
    replyCount: countMap.get(doc._id.toString()) ?? 0,
    createdAt: doc.createdAt.toISOString(),
    lastActivityAt: doc.lastActivityAt.toISOString(),
  }));
}

export async function createThread(userId: string, input: CreateThreadInput) {
  const title = filterForFeature("thread", input.title);
  const body = filterForFeature("thread", input.body);
  if (title.blocked || body.blocked) {
    throw new ThreadError("That post contains words we cannot accept.", 400);
  }
  await assertLinksAllowed(userId, [title.text, body.text]);

  await connectToDatabase();
  const authorAlias = input.postAsAnonymous ? randomAlias() : await nicknameFor(userId);
  const thread = await ThreadModel.create({
    authorId: userId,
    authorAlias,
    isAnonymous: input.postAsAnonymous,
    title: title.text,
    body: body.text,
    topic: input.topic,
    lastActivityAt: new Date(),
  });
  business.threadCreated();
  return thread._id.toString();
}

export async function getThreadDetail(
  threadId: string,
  viewerId?: string | null
): Promise<{
  thread: ThreadView;
  replies: ReplyView[];
  reactions: ReactionSummary[];
} | null> {
  await connectToDatabase();
  const thread = await ThreadModel.findById(threadId).lean();
  if (!thread || thread.isHiddenByReports) return null;

  const replyDocs = await ReplyModel.find({
    threadId: thread._id,
    isHiddenByReports: { $ne: true },
  })
    .sort({ createdAt: 1 })
    .lean();

  const reactions = await reactionSummaries(
    [
      { targetType: "thread", targetId: threadId },
      ...replyDocs.map((r) => ({
        targetType: "reply" as ReactionTargetType,
        targetId: r._id.toString(),
      })),
    ],
    viewerId
  );

  return {
    thread: {
      id: thread._id.toString(),
      title: thread.title,
      body: thread.body,
      topic: thread.topic,
      authorId: thread.authorId.toString(),
      authorAlias: thread.authorAlias,
      isAnonymous: thread.isAnonymous,
      locked: thread.locked,
      replyCount: replyDocs.length,
      createdAt: thread.createdAt.toISOString(),
      lastActivityAt: thread.lastActivityAt.toISOString(),
    },
    replies: replyDocs.map((r) => ({
      id: r._id.toString(),
      threadId: threadId,
      body: r.body,
      authorId: r.authorId.toString(),
      authorAlias: r.authorAlias,
      isAnonymous: r.isAnonymous,
      parentReplyId: r.parentReplyId?.toString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    reactions,
  };
}

async function resolveReplyAlias(
  userId: string,
  thread: { _id: Types.ObjectId; authorId: { toString(): string }; authorAlias: string; isAnonymous: boolean },
  postAsAnonymous: boolean
): Promise<{ alias: string; isAnonymous: boolean }> {
  if (!postAsAnonymous) return { alias: await nicknameFor(userId), isAnonymous: false };
  // Same anonymous author as the thread keeps the thread alias in this thread.
  if (thread.isAnonymous && thread.authorId.toString() === userId) {
    return { alias: thread.authorAlias, isAnonymous: true };
  }
  // Otherwise reuse this user's earlier anonymous alias in this thread, else mint one.
  const existing = await ReplyModel.findOne({
    threadId: thread._id,
    authorId: userId,
    isAnonymous: true,
  })
    .select("authorAlias")
    .lean();
  return {
    alias: (existing?.authorAlias as string) || randomAlias(),
    isAnonymous: true,
  };
}

export async function createReply(
  userId: string,
  threadId: string,
  input: CreateReplyInput
) {
  const filtered = filterForFeature("reply", input.body);
  if (filtered.blocked) {
    throw new ThreadError("That reply contains words we cannot accept.", 400);
  }
  await assertLinksAllowed(userId, [filtered.text]);

  await connectToDatabase();
  const thread = await ThreadModel.findById(threadId).lean();
  if (!thread || thread.isHiddenByReports) {
    throw new ThreadError("Thread not found.", 404);
  }
  if (thread.locked) {
    throw new ThreadError("This thread is locked by its author.", 409);
  }

  let parentReplyId: string | null = null;
  if (input.parentReplyId) {
    const parent = await ReplyModel.findOne({
      _id: input.parentReplyId,
      threadId: thread._id,
    })
      .select("parentReplyId")
      .lean();
    if (parent) {
      // One level only: replies to a child attach to its top-level parent.
      parentReplyId = parent.parentReplyId?.toString() ?? parent._id.toString();
    }
  }

  const { alias, isAnonymous } = await resolveReplyAlias(
    userId,
    thread,
    input.postAsAnonymous
  );

  const reply = await ReplyModel.create({
    threadId: thread._id,
    authorId: userId,
    authorAlias: alias,
    isAnonymous,
    body: filtered.text,
    parentReplyId,
  });
  await ThreadModel.updateOne(
    { _id: thread._id },
    { $set: { lastActivityAt: new Date() } }
  );
  if (thread.authorId.toString() !== userId) {
    await createNotification(
      thread.authorId.toString(),
      "thread_reply",
      `/threads/${thread._id}`
    );
  }
  business.replyCreated();
  return reply._id.toString();
}

export async function toggleReaction(
  userId: string,
  targetType: ReactionTargetType,
  targetId: string,
  reactionId: string
) {
  if (!(threadReactionIds as readonly string[]).includes(reactionId)) {
    throw new ThreadError("Unknown reaction.", 400);
  }
  await connectToDatabase();
  const existing = await ReactionModel.findOne({ targetType, targetId, userId });
  if (existing) {
    if (existing.reactionId === reactionId) {
      await existing.deleteOne();
    } else {
      existing.reactionId = reactionId;
      await existing.save();
    }
  } else {
    await ReactionModel.create({ targetType, targetId, userId, reactionId });
  }
  return reactionSummaries([{ targetType, targetId }], userId);
}

export async function setThreadLocked(threadId: string, userId: string, locked: boolean) {
  await connectToDatabase();
  const thread = await ThreadModel.findOneAndUpdate(
    { _id: threadId, authorId: userId },
    { $set: { locked } },
    { returnDocument: "after" }
  );
  if (!thread) throw new ThreadError("Thread not found or not yours.", 404);
  return thread.locked;
}

export async function deleteThread(threadId: string, userId: string) {
  await connectToDatabase();
  const thread = await ThreadModel.findOne({ _id: threadId, authorId: userId });
  if (!thread) throw new ThreadError("Thread not found or not yours.", 404);
  const replies = await ReplyModel.find({ threadId: thread._id }).select("_id").lean();
  await ReactionModel.deleteMany({
    $or: [
      { targetType: "thread", targetId: threadId },
      { targetType: "reply", targetId: { $in: replies.map((r) => r._id.toString()) } },
    ],
  });
  await ReplyModel.deleteMany({ threadId: thread._id });
  await thread.deleteOne();
}

export async function deleteReply(replyId: string, userId: string) {
  await connectToDatabase();
  const reply = await ReplyModel.findOne({ _id: replyId, authorId: userId });
  if (!reply) throw new ThreadError("Reply not found or not yours.", 404);
  await ReactionModel.deleteMany({ targetType: "reply", targetId: replyId });
  // Children become top-level orphans: detach them.
  await ReplyModel.updateMany(
    { parentReplyId: reply._id },
    { $set: { parentReplyId: null } }
  );
  await reply.deleteOne();
}
