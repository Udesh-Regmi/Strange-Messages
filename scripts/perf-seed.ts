/**
 * Perf seed data: creates test users/wishes/threads in the TEST database
 * and writes k6/data-seeds.json. Refuses to run in production or against a
 * non-test database (unless ALLOW_PERF_SEED_NONTEST=1, staging only).
 *
 *   MONGODB_URI_TEST=mongodb://127.0.0.1:27017/anonymous_message_test npm run perf:seed
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

import { newPublicId } from "../src/modules/wishes/wish.presenter";
import { ThreadModel } from "../src/modules/threads/threads.model";
import UserModel from "../src/modules/user/user.model";
import Wish from "../src/modules/wishes/wish.model";

const PASSWORD = "PerfPass123!";

async function main() {
  if (process.env.APP_ENV === "production") {
    throw new Error("Refusing to seed: APP_ENV=production.");
  }
  const uri = process.env.MONGODB_URI_TEST;
  if (!uri) throw new Error("MONGODB_URI_TEST is required (separate test database).");
  if (!uri.includes("test") && process.env.ALLOW_PERF_SEED_NONTEST !== "1") {
    throw new Error(
      "MONGODB_URI_TEST must point at a test database (name containing \"test\"), " +
        "or set ALLOW_PERF_SEED_NONTEST=1 (staging only).",
    );
  }

  await mongoose.connect(uri);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const users: { identifier: string; password: string; username: string; _id: string }[] = [];
  for (let i = 1; i <= 5; i++) {
    const username = `perf${i}`;
    const user = await UserModel.findOneAndUpdate(
      { username },
      {
        $set: {
          name: `Perf User ${i}`,
          email: `perf${i}@example.test`,
          password: passwordHash,
          isVerified: true,
          allowAnonQuestions: true,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    users.push({ identifier: username, password: PASSWORD, username, _id: user._id.toString() });
    console.log(`[perf:seed] user ${username}`);
  }

  const publicWishIds: string[] = [];
  const wishLinkIds: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const wishId = uuidv4();
    const publicId = newPublicId();
    await Wish.findOneAndUpdate(
      { wishId },
      {
        $set: {
          recipientName: `Perf Recipient ${i}`,
          dateOfBirth: new Date("1995-05-05"),
          description: `Perf wish ${i}: a short kind message for load testing. May your day be calm and bright always.`,
          relationship: "friend",
          occassion: "justBecause",
          imageUrls: [],
          createdBy: users[0]!.username,
          visibility: "community",
          publicId,
          isHiddenByReports: false,
        },
      },
      { upsert: true },
    );
    publicWishIds.push(publicId);
    wishLinkIds.push(wishId);
    console.log(`[perf:seed] wish ${i} (${publicId})`);
  }

  const threadIds: string[] = [];
  const ownerId = new mongoose.Types.ObjectId(users[0]!._id);
  for (let i = 1; i <= 3; i++) {
    const thread = await ThreadModel.create({
      authorId: ownerId,
      authorAlias: "PerfUser",
      isAnonymous: false,
      title: `Perf thread ${i}: a quiet test topic`,
      body: "A seeded thread body for load tests. Reply kindly.",
      topic: "general",
      locked: false,
      isHiddenByReports: false,
      lastActivityAt: new Date(),
    });
    threadIds.push(thread._id.toString());
    console.log(`[perf:seed] thread ${i}`);
  }

  const outPath = path.join(process.cwd(), "k6/data-seeds.json");
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        users: users.map(({ identifier, password, username }) => ({ identifier, password, username })),
        publicWishIds,
        wishLinkIds,
        threadIds,
      },
      null,
      2,
    ),
  );
  console.log(`[perf:seed] wrote ${outPath}`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("[perf:seed] failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
