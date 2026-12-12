import { areas, areaById } from "@/config/areas";
import { nearbyConfig } from "@/config/nearby";
import { connectToDatabase } from "@/lib/database";
import { getHiddenUserIdsFor } from "@/modules/safety/block.service";
import { getMutedTargetIdsFor, isMuted } from "@/modules/safety/mute.service";
import { filterForFeature } from "@/modules/safety/word-filter.service";
import { ReportModel } from "@/modules/safety/report.model";
import UserModel from "@/modules/user/user.model";
import { VibeCardModel } from "@/modules/vibe-card/vibe-card.model";
import { reactionSummaries, type ReactionSummary } from "@/modules/threads/threads.service";
import { RoomMessageModel, RoomPresenceModel } from "./nearby.model";

export class NearbyError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type RoomInfo = {
  id: string;
  label: string;
  city?: string;
  kind: "area" | "topic";
  onlineCount: number;
  isMine?: boolean;
};

export type RoomMessageView = {
  id: string;
  roomId: string;
  alias: string;
  colorSeed: number;
  text: string;
  /** Opaque ref used only to start a mutual-consent connection (Level 0). */
  authorId: string;
  mine: boolean;
  createdAt: string;
};

function assertEnabled() {
  if (!nearbyConfig.enabled) {
    throw new NearbyError("Nearby rooms are turned off right now.", 503);
  }
}

async function assertAgeConfirmed(userId: string) {
  const user = await UserModel.findById(userId).select("ageConfirmedAt").lean();
  if (!user?.ageConfirmedAt) {
    throw new NearbyError("Please confirm you are 18 or older first.", 403);
  }
}

export function resolveRoom(roomId: string): RoomInfo | null {
  const area = areaById(roomId);
  if (area) return { id: area.id, label: area.label, city: area.city, kind: "area", onlineCount: 0 };
  const topic = nearbyConfig.topicRooms.find((t) => t.id === roomId);
  if (topic) return { id: topic.id, label: topic.label, kind: "topic", onlineCount: 0 };
  return null;
}

export async function listRooms(
  viewerId: string
): Promise<{ rooms: RoomInfo[]; myAreaId: string | null }> {
  assertEnabled();
  await assertAgeConfirmed(viewerId);
  await connectToDatabase();

  const freshSince = new Date(Date.now() - nearbyConfig.presenceWindowMinutes * 60000);
  const [presence, myCard] = await Promise.all([
    RoomPresenceModel.find({ lastSeenAt: { $gte: freshSince } })
      .select("roomId")
      .lean<{ roomId: string }[]>(),
    VibeCardModel.findOne({ userId: viewerId }).select("area").lean(),
  ]);
  const counts = new Map<string, number>();
  for (const row of presence) counts.set(row.roomId, (counts.get(row.roomId) ?? 0) + 1);

  const myAreaId = (myCard?.area as string) || null;
  const rooms: RoomInfo[] = [
    ...areas.map((area) => ({
      id: area.id,
      label: area.label,
      city: area.city,
      kind: "area" as const,
      onlineCount: counts.get(area.id) ?? 0,
      isMine: area.id === myAreaId,
    })),
    ...nearbyConfig.topicRooms.map((topic) => ({
      id: topic.id,
      label: topic.label,
      city: topic.topic,
      kind: "topic" as const,
      onlineCount: counts.get(topic.id) ?? 0,
    })),
  ];
  return { rooms, myAreaId };
}

async function assertNotMutedInRoom(userId: string, roomId: string, alias: string) {
  const [userMuted, aliasMuted] = await Promise.all([
    isMuted(userId, "user", userId),
    isMuted(userId, "room", `${roomId}:${alias}`),
  ]);
  if (userMuted || aliasMuted) {
    throw new NearbyError("You cannot post in this room right now.", 403);
  }
}

/** Repeat offenders (3+ actioned reports as a user) get an automatic room mute. */
async function maybeAutoMute(userId: string, roomId: string, alias: string) {
  const count = await ReportModel.countDocuments({
    targetType: "user",
    targetId: userId,
    status: "actioned",
  });
  if (count >= nearbyConfig.autoMuteReportCount) {
    const { muteTarget } = await import("@/modules/safety/mute.service");
    await muteTarget(
      userId,
      "room",
      `${roomId}:${alias}`,
      new Date(Date.now() + nearbyConfig.autoMuteHours * 3600000)
    ).catch(() => null);
  }
}

export async function postRoomMessage(input: {
  roomId: string;
  userId: string;
  alias: string;
  colorSeed: number;
  text: string;
}): Promise<RoomMessageView> {
  assertEnabled();
  if (!resolveRoom(input.roomId)) throw new NearbyError("Room not found.", 404);
  await assertAgeConfirmed(input.userId);

  const filtered = filterForFeature("roomMessage", input.text);
  if (filtered.blocked) {
    throw new NearbyError("That message contains words we cannot accept.", 400);
  }
  if (filtered.analysis.linkCount > 0) {
    throw new NearbyError("Links are not allowed in nearby rooms yet.", 400);
  }

  await connectToDatabase();
  await assertNotMutedInRoom(input.userId, input.roomId, input.alias);
  await maybeAutoMute(input.userId, input.roomId, input.alias);

  const last = await RoomMessageModel.findOne({
    roomId: input.roomId,
    senderId: input.userId,
  })
    .sort({ createdAt: -1 })
    .select("createdAt")
    .lean();
  if (last) {
    const waitMs = nearbyConfig.slowModeSeconds * 1000 - (Date.now() - last.createdAt.getTime());
    if (waitMs > 0) {
      throw new NearbyError("Please wait a few seconds between messages.", 429);
    }
  }

  const message = await RoomMessageModel.create({
    roomId: input.roomId,
    senderId: input.userId,
    alias: input.alias.slice(0, 40),
    colorSeed: input.colorSeed,
    text: filtered.text.slice(0, nearbyConfig.maxMessageLength),
    flagged: filtered.flagged,
    expiresAt: new Date(Date.now() + nearbyConfig.messageTtlHours * 3600000),
  });

  return {
    id: message._id.toString(),
    roomId: input.roomId,
    alias: message.alias,
    colorSeed: message.colorSeed,
    text: message.text,
    authorId: input.userId,
    mine: true,
    createdAt: message.createdAt.toISOString(),
  };
}

export async function listRoomMessages(
  roomId: string,
  viewerId: string
): Promise<{ messages: RoomMessageView[]; reactions: ReactionSummary[] }> {
  assertEnabled();
  if (!resolveRoom(roomId)) throw new NearbyError("Room not found.", 404);
  await assertAgeConfirmed(viewerId);
  await connectToDatabase();

  const [hiddenIds, mutedAliases] = await Promise.all([
    getHiddenUserIdsFor(viewerId),
    getMutedTargetIdsFor(viewerId, "room"),
  ]);
  const mutedForRoom = new Set(
    mutedAliases
      .filter((key) => key.startsWith(`${roomId}:`))
      .map((key) => key.slice(roomId.length + 1))
  );

  const docs = await RoomMessageModel.find({ roomId })
    .select("+senderId alias colorSeed text createdAt")
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();

  const visible = docs.filter((doc) => {
    const sender = doc.senderId?.toString();
    if (sender && hiddenIds.includes(sender)) return false;
    if (mutedForRoom.has(doc.alias)) return false;
    return true;
  });

  const reactions = await reactionSummaries(
    visible.map((doc) => ({
      targetType: "room_message" as const,
      targetId: doc._id.toString(),
    })),
    viewerId
  );

  return {
    messages: visible.reverse().map((doc) => ({
      id: doc._id.toString(),
      roomId,
      alias: doc.alias,
      colorSeed: doc.colorSeed,
      text: doc.text,
      authorId: doc.senderId?.toString() ?? "",
      mine: doc.senderId?.toString() === viewerId,
      createdAt: doc.createdAt.toISOString(),
    })),
    reactions,
  };
}

export async function heartbeatPresence(roomId: string, userId: string, alias: string) {
  assertEnabled();
  if (!resolveRoom(roomId)) throw new NearbyError("Room not found.", 404);
  await assertAgeConfirmed(userId);
  await connectToDatabase();
  await RoomPresenceModel.updateOne(
    { roomId, userId },
    { $set: { roomId, userId, alias: alias.slice(0, 40), lastSeenAt: new Date() } },
    { upsert: true }
  );
  const freshSince = new Date(Date.now() - nearbyConfig.presenceWindowMinutes * 60000);
  const onlineCount = await RoomPresenceModel.countDocuments({
    roomId,
    lastSeenAt: { $gte: freshSince },
  });
  return { onlineCount };
}

export { assertAgeConfirmed as assertNearbyAgeConfirmed };
