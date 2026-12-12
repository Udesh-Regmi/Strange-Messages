import { connectionConfig } from "@/config/connections";
import { business } from "@/lib/metrics";
import { icebreakerById, pickIcebreakers, type Icebreaker } from "@/config/icebreakers";
import { areas } from "@/config/areas";
import { connectToDatabase } from "@/lib/database";
import { getSharedInterests, matchBonus } from "@/lib/match";
import {
  getVisibleFields,
  mutualRevealLevel,
  normalizeRevealLevel,
  type RevealLevel,
} from "@/lib/reveal";
import { getHiddenUserIdsFor, isBlockedEitherWay } from "@/modules/safety/block.service";
import { getMutedTargetIdsFor } from "@/modules/safety/mute.service";
import { createNotification } from "@/modules/notification/notification.service";
import { filterText } from "@/modules/safety/word-filter.service";
import UserModel from "@/modules/user/user.model";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import { toVibeCardView, type VibeCardRaw, type VibeCardView } from "@/lib/vibe";
import {
  ChatMessageModel,
  ConnectionModel,
  ConversationModel,
  SuggestionLogModel,
  sortedPair,
  type Connection,
} from "./connection.model";
import { connectionAlias } from "@/config/connections";

export class ConnectionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type ConnectionDoc = Connection & { _id: { toString(): string } };

function pairOf(doc: ConnectionDoc, userId: string): { otherId: string; iAmA: boolean } {
  const a = doc.userA.toString();
  const b = doc.userB.toString();
  return userId === a ? { otherId: b, iAmA: true } : { otherId: a, iAmA: false };
}

async function rawVibeFor(userId: string): Promise<VibeCardRaw | null> {
  const doc = await VibeCardModel.findOne({ userId }).lean();
  if (!doc) return null;
  return doc as unknown as VibeCardRaw;
}

/** Gated view for chat/requests: reveal level decides which fields exist at all. */
function gatedView(
  raw: VibeCardRaw | null,
  mutual: RevealLevel,
  sharedIds: string[]
): VibeCardView | null {
  if (!raw) return null;
  const visible = getVisibleFields(raw, mutual);
  const pick = <K extends keyof VibeCardRaw>(key: K): VibeCardRaw[K] | undefined =>
    visible[key as keyof typeof visible] ? raw[key] : undefined;
  return {
    username: raw.username,
    nickname: pick("nickname"),
    ageRange: pick("ageRange"),
    favoriteSong: pick("favoriteSong"),
    greenFlag: pick("greenFlag"),
    promptId: pick("promptAnswer") ? raw.promptId : undefined,
    promptAnswer: pick("promptAnswer"),
    lookingFor: pick("lookingFor"),
    // Shared interests are visible at every level; the full list only at level 2.
    interests:
      mutual >= 2 && visible.interests ? (raw.interests ?? []) : sharedIds,
    // Area is allowed at level 0 ("shared interests and area"), gated by owner at 2.
    area: mutual >= 2 ? pick("area") : raw.fieldVisibility?.area === false ? undefined : raw.area,
    photoUrl: visible.photo ? raw.photoUrl : undefined,
    photoMode: raw.photoMode ?? "clear",
    hideUsername: Boolean(raw.isAnonymous),
  };
}

export type ConnectionView = {
  id: string;
  otherUserId: string;
  otherAlias: string;
  status: string;
  direction: "initiator" | "recipient";
  icebreaker: Icebreaker | null;
  note?: string;
  mutualLevel: RevealLevel;
  myLevel: number;
  theirLevel: number;
  proposal: { byMe: boolean; level: RevealLevel } | null;
  createdAt: string;
  acceptedAt?: string;
  otherCard: VibeCardView | null;
  sharedInterestLabels: string[];
  matchScore: number;
};

async function toView(doc: ConnectionDoc, viewerId: string): Promise<ConnectionView> {
  const { otherId, iAmA } = pairOf(doc, viewerId);
  const myRaw = await rawVibeFor(viewerId);
  const otherRaw = await rawVibeFor(otherId);
  const shared = getSharedInterests(myRaw?.interests ?? [], otherRaw?.interests ?? []);
  const mutual = mutualRevealLevel(doc.reveal.levelA, doc.reveal.levelB);
  const myLevel = iAmA ? doc.reveal.levelA : doc.reveal.levelB;
  const theirLevel = iAmA ? doc.reveal.levelB : doc.reveal.levelA;
  const proposedByMe = doc.reveal.proposedBy
    ? doc.reveal.proposedBy.toString() === viewerId
    : false;

  let status: string = doc.status;
  // Declines are silent: the initiator only ever sees "unavailable".
  if (status === "declined" && doc.initiator.toString() === viewerId) {
    status = "unavailable";
  }

  return {
    id: doc._id.toString(),
    otherUserId: otherId,
    otherAlias: connectionAlias(`${doc._id.toString()}:${otherId}`),
    status,
    direction: doc.initiator.toString() === viewerId ? "initiator" : "recipient",
    icebreaker: icebreakerById(doc.icebreakerId) ?? null,
    note: doc.note || undefined,
    mutualLevel: mutual,
    myLevel,
    theirLevel,
    proposal: doc.reveal.proposedBy
      ? { byMe: proposedByMe, level: normalizeRevealLevel(doc.reveal.proposedLevel) }
      : null,
    createdAt: doc.createdAt.toISOString(),
    acceptedAt: doc.acceptedAt?.toISOString(),
    otherCard: gatedView(otherRaw, mutual, shared.ids),
    sharedInterestLabels: shared.labels,
    matchScore: Math.round(shared.score),
  };
}

async function findPairConnection(a: string, b: string) {
  const [userA, userB] = sortedPair(a, b);
  return ConnectionModel.findOne({ userA, userB });
}

export async function assertAgeConfirmed(userId: string) {
  const user = await UserModel.findById(userId).select("ageConfirmedAt").lean();
  if (!user?.ageConfirmedAt) {
    throw new ConnectionError("Please confirm you are 18 or older first.", 403);
  }
}

export async function getIcebreakerOptions(senderId: string): Promise<Icebreaker[]> {
  await connectToDatabase();
  const recent = await ConnectionModel.find({ initiator: senderId })
    .sort({ createdAt: -1 })
    .limit(10)
    .select("icebreakerId")
    .lean<{ icebreakerId?: string }[]>();
  const avoid = recent.map((r) => r.icebreakerId).filter(Boolean) as string[];
  return pickIcebreakers(3, avoid);
}

export type SuggestionView = {
  userId: string;
  card: VibeCardView;
  sharedInterestLabels: string[];
  matchScore: number;
  sameArea: boolean;
};

export async function getSuggestions(
  viewerId: string,
  filters: { area?: string; interest?: string; lookingFor?: string } = {}
): Promise<{ suggestions: SuggestionView[]; shownToday: number; dailyLimit: number }> {
  await connectToDatabase();
  await assertAgeConfirmed(viewerId);

  const today = new Date().toISOString().slice(0, 10);
  const [myCard, logged] = await Promise.all([
    rawVibeFor(viewerId),
    SuggestionLogModel.find({ viewerId, day: today }).select("targetId").lean(),
  ]);
  const shownToday = logged.length;
  const remaining = Math.max(0, connectionConfig.dailySuggestions - shownToday);
  if (remaining === 0) {
    return { suggestions: [], shownToday, dailyLimit: connectionConfig.dailySuggestions };
  }
  const loggedIds = new Set(logged.map((l) => l.targetId.toString()));

  const hiddenIds = await getHiddenUserIdsFor(viewerId);
  const mutedUserIds = await getMutedTargetIdsFor(viewerId, "user");
  const exclude = new Set<string>([viewerId, ...hiddenIds, ...mutedUserIds, ...loggedIds]);

  const cardFilter: Record<string, unknown> = {
    userId: { $nin: [...exclude] },
    visibility: "public",
    // Only admin-approved cards (or legacy cards predating moderation) can be suggested.
    $or: [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }],
  };
  if (filters.area) cardFilter.area = filters.area;
  if (filters.lookingFor) cardFilter.lookingFor = filters.lookingFor;
  if (filters.interest) cardFilter.interests = filters.interest;

  const candidates = await VibeCardModel.find(cardFilter).limit(120).lean();
  const scored: SuggestionView[] = [];

  for (const rawDoc of candidates) {
    const raw = rawDoc as unknown as VibeCardRaw & { userId: { toString(): string } };
    const targetId = raw.userId.toString();
    if (exclude.has(targetId)) continue;

    const [targetUser, existing] = await Promise.all([
      UserModel.findById(targetId).select("ageConfirmedAt").lean(),
      findPairConnection(viewerId, targetId),
    ]);
    if (!targetUser?.ageConfirmedAt) continue;
    if (existing && existing.status !== "ended") continue;

    const shared = getSharedInterests(myCard?.interests ?? [], raw.interests ?? []);
    const sameArea = Boolean(myCard?.area) && myCard?.area === raw.area;
    const sameLookingFor =
      Boolean(myCard?.lookingFor) && myCard?.lookingFor === raw.lookingFor;
    const isValidArea = Boolean(raw.area && areas.some((a) => a.id === raw.area));
    void isValidArea;
    scored.push({
      userId: targetId,
      card: toVibeCardView(raw),
      sharedInterestLabels: shared.labels,
      matchScore: Math.round(
        shared.score + matchBonus({ sameArea, sameLookingFor })
      ),
      sameArea,
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore);
  const picked = scored.slice(0, remaining);

  if (picked.length > 0) {
    await SuggestionLogModel.insertMany(
      picked.map((p) => ({ viewerId, targetId: p.userId, day: today })),
      { ordered: false }
    ).catch(() => null);
  }

  return {
    suggestions: picked,
    shownToday: shownToday + picked.length,
    dailyLimit: connectionConfig.dailySuggestions,
  };
}

export async function sendConnectionRequest(input: {
  senderId: string;
  targetId: string;
  icebreakerId: string;
  note?: string;
}) {
  const { senderId, targetId } = input;
  if (senderId === targetId) {
    throw new ConnectionError("You cannot request yourself.", 400);
  }
  await connectToDatabase();
  await assertAgeConfirmed(senderId);
  await assertAgeConfirmed(targetId);

  if (await isBlockedEitherWay(senderId, targetId)) {
    throw new ConnectionError("This person is not available.", 403);
  }

  const target = await UserModel.findById(targetId)
    .select("connectionRequestPolicy")
    .lean();
  const policy = target?.connectionRequestPolicy ?? "everyone";
  if (policy === "nobody") {
    throw new ConnectionError("This person is not available.", 403);
  }
  if (policy === "shared") {
    const [mine, theirs] = await Promise.all([rawVibeFor(senderId), rawVibeFor(targetId)]);
    const shared = getSharedInterests(mine?.interests ?? [], theirs?.interests ?? []);
    if (shared.ids.length === 0) {
      throw new ConnectionError("This person only accepts requests from shared interests.", 403);
    }
  }

  const pendingCount = await ConnectionModel.countDocuments({
    initiator: senderId,
    status: "pending",
  });
  if (pendingCount >= connectionConfig.maxPendingRequests) {
    throw new ConnectionError("You have too many pending requests right now.", 400);
  }

  const [userA, userB] = sortedPair(senderId, targetId);
  const existing = await ConnectionModel.findOne({ userA, userB });
  if (existing) {
    if (existing.status === "pending" || existing.status === "active") {
      throw new ConnectionError("A request already exists with this person.", 409);
    }
    if (existing.status === "declined" && existing.declinedAt) {
      const cooldownMs = connectionConfig.declineCooldownDays * 86400000;
      if (Date.now() - existing.declinedAt.getTime() < cooldownMs) {
        throw new ConnectionError("Please wait a while before trying again.", 403);
      }
    }
    if (existing.status === "blocked") {
      throw new ConnectionError("This person is not available.", 403);
    }
    // ended / declined-after-cooldown: reset into a fresh pending request
    existing.initiator = senderId as never;
    existing.status = "pending";
    existing.icebreakerId = input.icebreakerId;
    existing.note = input.note?.slice(0, connectionConfig.maxNoteLength);
    existing.declinedAt = undefined;
    existing.acceptedAt = undefined;
    existing.reveal = { levelA: 0, levelB: 0, proposedBy: null, proposedLevel: null };
    await existing.save();
    await createNotification(targetId, "connection_request", `/connections/${existing._id}`);
    business.connectionRequest();
    return existing._id.toString();
  }

  const created = await ConnectionModel.create({
    userA,
    userB,
    initiator: senderId,
    status: "pending",
    icebreakerId: input.icebreakerId,
    note: input.note?.slice(0, connectionConfig.maxNoteLength),
    reveal: { levelA: 0, levelB: 0 },
  });
  await createNotification(targetId, "connection_request", `/connections/${created._id}`);
  business.connectionRequest();
  return created._id.toString();
}

async function findOwnedConnection(connectionId: string, userId: string) {
  await connectToDatabase();
  const doc = await ConnectionModel.findById(connectionId);
  if (!doc) throw new ConnectionError("Connection not found.", 404);
  const ids = [doc.userA.toString(), doc.userB.toString()];
  if (!ids.includes(userId)) throw new ConnectionError("Connection not found.", 404);
  return doc;
}

export async function respondToRequest(
  connectionId: string,
  userId: string,
  accept: boolean
) {
  const doc = await findOwnedConnection(connectionId, userId);
  if (doc.status !== "pending") {
    throw new ConnectionError("This request is no longer pending.", 409);
  }
  if (doc.initiator.toString() === userId) {
    throw new ConnectionError("Only the other person can answer this request.", 403);
  }
  if (accept) {
    doc.status = "active";
    doc.acceptedAt = new Date();
    await doc.save();
    await ConversationModel.updateOne(
      { connectionId: doc._id },
      { $setOnInsert: { connectionId: doc._id } },
      { upsert: true }
    );
    await createNotification(
      doc.initiator.toString(),
      "connection_accepted",
      `/connections/${doc._id}`
    );
  } else {
    doc.status = "declined";
    doc.declinedAt = new Date();
    await doc.save();
  }
  return doc._id.toString();
}

export async function endConnection(connectionId: string, userId: string) {
  const doc = await findOwnedConnection(connectionId, userId);
  if (doc.status === "pending" && doc.initiator.toString() !== userId) {
    // Recipient ending a pending request is a silent decline.
    doc.status = "declined";
    doc.declinedAt = new Date();
  } else {
    doc.status = "ended";
  }
  await doc.save();
}

export async function listConnections(
  viewerId: string,
  tab: "received" | "sent" | "connected"
): Promise<ConnectionView[]> {
  await connectToDatabase();
  let docs: Connection[] = [];
  if (tab === "connected") {
    docs = await ConnectionModel.find({
      status: "active",
      $or: [{ userA: viewerId }, { userB: viewerId }],
    })
      .sort({ acceptedAt: -1 })
      .lean();
  } else if (tab === "received") {
    docs = await ConnectionModel.find({
      status: "pending",
      initiator: { $ne: viewerId },
      $or: [{ userA: viewerId }, { userB: viewerId }],
    })
      .sort({ createdAt: -1 })
      .lean();
  } else {
    docs = await ConnectionModel.find({
      initiator: viewerId,
      status: { $in: ["pending", "declined", "ended"] },
    })
      .sort({ createdAt: -1 })
      .lean();
  }
  // Hide anyone the viewer blocked (both directions) from every tab.
  const hidden = new Set(await getHiddenUserIdsFor(viewerId));
  const visible = docs.filter((d) => {
    const other = pairOf(d as ConnectionDoc, viewerId).otherId;
    return !hidden.has(other);
  });
  return Promise.all(visible.map((d) => toView(d as ConnectionDoc, viewerId)));
}

export async function getConnectionView(
  connectionId: string,
  viewerId: string
): Promise<ConnectionView> {
  const doc = await findOwnedConnection(connectionId, viewerId);
  if (await isBlockedEitherWay(viewerId, pairOf(doc as ConnectionDoc, viewerId).otherId)) {
    const view = await toView(doc as ConnectionDoc, viewerId);
    return { ...view, status: "blocked", otherCard: null };
  }
  return toView(doc as ConnectionDoc, viewerId);
}

export async function proposeReveal(
  connectionId: string,
  userId: string,
  level: RevealLevel
) {
  const doc = await findOwnedConnection(connectionId, userId);
  if (doc.status !== "active") throw new ConnectionError("Chat is not open yet.", 409);
  const mutual = mutualRevealLevel(doc.reveal.levelA, doc.reveal.levelB);
  if (level !== mutual + 1) {
    throw new ConnectionError("You can only propose the next level.", 400);
  }
  if (doc.reveal.proposedBy) {
    throw new ConnectionError("A reveal is already waiting.", 409);
  }
  const iAmA = doc.userA.toString() === userId;
  if (iAmA) doc.reveal.levelA = level;
  else doc.reveal.levelB = level;
  doc.reveal.proposedBy = userId as never;
  doc.reveal.proposedLevel = level;
  await doc.save();
  await createNotification(
    pairOf(doc as ConnectionDoc, userId).otherId,
    "reveal_proposal",
    `/connections/${doc._id}`
  );
}

export async function respondToReveal(connectionId: string, userId: string, accept: boolean) {
  const doc = await findOwnedConnection(connectionId, userId);
  if (!doc.reveal.proposedBy || doc.reveal.proposedBy.toString() === userId) {
    throw new ConnectionError("No reveal is waiting for you.", 409);
  }
  const level = normalizeRevealLevel(doc.reveal.proposedLevel);
  doc.reveal.proposedBy = null;
  doc.reveal.proposedLevel = null;
  if (accept) {
    doc.reveal.levelA = level;
    doc.reveal.levelB = level;
  }
  await doc.save();
}

export async function stepBackReveal(connectionId: string, userId: string, level: RevealLevel) {
  const doc = await findOwnedConnection(connectionId, userId);
  const iAmA = doc.userA.toString() === userId;
  if (iAmA) doc.reveal.levelA = level;
  else doc.reveal.levelB = level;
  if (doc.reveal.proposedBy?.toString() === userId) {
    doc.reveal.proposedBy = null;
    doc.reveal.proposedLevel = null;
  }
  await doc.save();
}

// ---------- Chat ----------

export type ChatMessageView = {
  id: string;
  senderId: string;
  text: string;
  mine: boolean;
  readAt?: string;
  createdAt: string;
};

async function activeConnection(connectionId: string, userId: string) {
  const doc = await findOwnedConnection(connectionId, userId);
  if (doc.status !== "active") {
    throw new ConnectionError("Chat is not open yet.", 409);
  }
  const otherId = pairOf(doc as ConnectionDoc, userId).otherId;
  if (await isBlockedEitherWay(userId, otherId)) {
    throw new ConnectionError("This connection is closed.", 403);
  }
  return doc;
}

async function conversationFor(connectionId: string, userId: string) {
  const doc = await activeConnection(connectionId, userId);
  const conversation = await ConversationModel.findOne({ connectionId: doc._id });
  if (!conversation) throw new ConnectionError("Chat not found.", 404);
  return { doc, conversation };
}

export async function sendChatMessage(
  connectionId: string,
  senderId: string,
  rawText: string
): Promise<{ message: ChatMessageView; masked: boolean; flagged: boolean }> {
  const { doc, conversation } = await conversationFor(connectionId, senderId);
  const mutual = mutualRevealLevel(doc.reveal.levelA, doc.reveal.levelB);
  const filtered = filterText(rawText, "mask", {
    maskContactInfo: connectionConfig.maskContactUntilReveal2 && mutual < 2,
  });
  if (filtered.blocked) {
    throw new ConnectionError("That message contains words we cannot accept.", 400);
  }
  const message = await ChatMessageModel.create({
    conversationId: conversation._id,
    senderId,
    text: filtered.text,
  });
  await ConversationModel.updateOne(
    { _id: conversation._id },
    { $set: { lastMessageAt: new Date() } }
  );
  business.chatMessage();
  return {
    message: {
      id: message._id.toString(),
      senderId,
      text: message.text,
      mine: true,
      createdAt: message.createdAt.toISOString(),
    },
    masked: filtered.matchedWords.length > 0,
    flagged: filtered.flagged,
  };
}

export async function listChatMessages(
  connectionId: string,
  viewerId: string,
  options: { before?: string; limit?: number } = {}
): Promise<ChatMessageView[]> {
  const { conversation } = await conversationFor(connectionId, viewerId);
  const filter: Record<string, unknown> = {
    conversationId: conversation._id,
    deletedForAll: { $ne: true },
    deletedFor: { $ne: viewerId },
  };
  if (options.before) filter.createdAt = { $lt: new Date(options.before) };
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const docs = await ChatMessageModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return docs.reverse().map((m) => ({
    id: m._id.toString(),
    senderId: m.senderId.toString(),
    text: m.text,
    mine: m.senderId.toString() === viewerId,
    readAt: m.readAt?.toISOString(),
    createdAt: m.createdAt.toISOString(),
  }));
}

export async function markChatRead(connectionId: string, viewerId: string) {
  const { conversation } = await conversationFor(connectionId, viewerId);
  await ChatMessageModel.updateMany(
    {
      conversationId: conversation._id,
      senderId: { $ne: viewerId },
      readAt: null,
      deletedForAll: { $ne: true },
    },
    { $set: { readAt: new Date() } }
  );
}

export async function deleteChatMessage(
  connectionId: string,
  viewerId: string,
  messageId: string,
  mode: "me" | "everyone"
) {
  const { conversation } = await conversationFor(connectionId, viewerId);
  const message = await ChatMessageModel.findOne({
    _id: messageId,
    conversationId: conversation._id,
  });
  if (!message) throw new ConnectionError("Message not found.", 404);
  if (mode === "everyone") {
    if (message.senderId.toString() !== viewerId) {
      throw new ConnectionError("Only the sender can delete for everyone.", 403);
    }
    const ageMs = Date.now() - message.createdAt.getTime();
    if (ageMs > connectionConfig.deleteForEveryoneMinutes * 60000) {
      throw new ConnectionError("That message is too old to delete for everyone.", 403);
    }
    message.deletedForAll = true;
    await message.save();
  } else {
    if (!message.deletedFor.some((id) => id.toString() === viewerId)) {
      message.deletedFor.push(viewerId as never);
      await message.save();
    }
  }
}

export async function getUnreadCounts(viewerId: string) {
  await connectToDatabase();
  const [pendingRequests, active] = await Promise.all([
    ConnectionModel.countDocuments({
      status: "pending",
      initiator: { $ne: viewerId },
      $or: [{ userA: viewerId }, { userB: viewerId }],
    }),
    ConnectionModel.find({
      status: "active",
      $or: [{ userA: viewerId }, { userB: viewerId }],
    })
      .select("_id")
      .lean(),
  ]);
  const conversationIds = (
    await ConversationModel.find({
      connectionId: { $in: active.map((c) => c._id) },
    })
      .select("_id")
      .lean()
  ).map((c) => c._id);
  const unreadMessages = conversationIds.length
    ? await ChatMessageModel.countDocuments({
        conversationId: { $in: conversationIds },
        senderId: { $ne: viewerId },
        readAt: null,
        deletedForAll: { $ne: true },
        deletedFor: { $ne: viewerId },
      })
    : 0;
  return {
    pendingRequests,
    unreadMessages,
    total: pendingRequests + unreadMessages,
  };
}
