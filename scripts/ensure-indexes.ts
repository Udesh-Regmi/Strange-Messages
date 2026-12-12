/**
 * Create/sync all Mongo indexes explicitly (run on deploy):
 *   npm run indexes
 * Safe to run repeatedly. Also verifies the nearby-message TTL index
 * (RoomMessage.expiresAt, expireAfterSeconds: 0) exists.
 */
import mongoose from "mongoose";

import { connectToDatabase } from "../src/lib/database";
import { AnonQuestionModel } from "../src/modules/anon-question/anon-question.model";
import { ChatMessageModel, ConnectionModel, ConversationModel, SuggestionLogModel } from "../src/modules/connection/connection.model";
import { GroupWishMessageModel } from "../src/modules/group-wish/group-wish.model";
import { RoomMessageModel, RoomPresenceModel } from "../src/modules/nearby/nearby.model";
import { NotificationModel } from "../src/modules/notification/notification.model";
import { BlockModel } from "../src/modules/safety/block.model";
import { MuteModel } from "../src/modules/safety/mute.model";
import { ReportModel } from "../src/modules/safety/report.model";
import { SavedItemModel } from "../src/modules/saved/saved.model";
import { ReactionModel, ReplyModel, ThreadModel } from "../src/modules/threads/threads.model";
import UserModel from "../src/modules/user/user.model";
import { VibeCardModel } from "../src/modules/vibe-card/vibe-card.model";
import { WishLoveModel } from "../src/modules/wish-love/wish-love.model";
import { WishReplyModel } from "../src/modules/wish-reply/wish-reply.model";
import Wish from "../src/modules/wishes/wish.model";

const models = [
  UserModel,
  Wish,
  ThreadModel,
  ReplyModel,
  ReactionModel,
  VibeCardModel,
  ConnectionModel,
  ConversationModel,
  ChatMessageModel,
  SuggestionLogModel,
  RoomMessageModel,
  RoomPresenceModel,
  NotificationModel,
  BlockModel,
  MuteModel,
  ReportModel,
  SavedItemModel,
  AnonQuestionModel,
  GroupWishMessageModel,
  WishLoveModel,
  WishReplyModel,
];

async function main() {
  await connectToDatabase();
  for (const model of models) {
    await model.syncIndexes();
    console.log(`[indexes] synced ${model.collection.name}`);
  }
  const indexes = await RoomMessageModel.collection.indexes();
  const ttl = indexes.find((i) => i.key && "expiresAt" in i.key);
  if (!ttl || ttl.expireAfterSeconds !== 0) {
    throw new Error("TTL index on RoomMessage.expiresAt is missing or wrong.");
  }
  console.log("[indexes] TTL verified: RoomMessage.expiresAt (expireAfterSeconds: 0)");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("[indexes] failed", error instanceof Error ? error.message : error);
  process.exit(1);
});
