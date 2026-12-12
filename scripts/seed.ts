/**
 * Seed the database from environment variables.
 *
 * Usage:
 *   npm run seed
 *
 * All values are read from .env / .env.local so no credentials are ever
 * committed. Passwords are hashed before storage and never logged.
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectToDatabase } from "../src/lib/database";
import UserModel from "../src/modules/user/user.model";
import {
  emailValidation,
  passwordValidation,
  usernameValidation,
} from "../src/modules/auth/auth.schemas";

// `@next/env` ships as CommonJS; require it so the script works under tsx
// without relying on Node's CJS default-interop behaviour.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { loadEnvConfig } = require("@next/env") as typeof import("@next/env");
loadEnvConfig(process.cwd());

type SeedUserInput = {
  username: string;
  email: string;
  password: string;
  name?: string;
  messages?: string[];
  connections?: string[];
};

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing "${name}". Add it to .env.local (never commit real credentials).`
    );
  }
  return value;
}

function parseJsonEnv<T>(name: string, fallback: T): T {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`"${name}" must contain valid JSON.`);
  }
}

function parseMessages(): string[] {
  const parsed = parseJsonEnv<unknown>("SEED_MESSAGES", []);
  if (!Array.isArray(parsed)) {
    throw new Error('"SEED_MESSAGES" must be a JSON array of strings.');
  }
  return parsed
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && "content" in item) {
        const content = (item as { content?: unknown }).content;
        if (typeof content === "string") return content.trim();
      }
      return "";
    })
    .filter(Boolean);
}

function parseConnections(): string[] {
  return (process.env.SEED_CONNECTIONS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function parseExtraUsers(): SeedUserInput[] {
  const parsed = parseJsonEnv<SeedUserInput[]>("SEED_EXTRA_USERS", []);
  if (!Array.isArray(parsed)) {
    throw new Error('"SEED_EXTRA_USERS" must be a JSON array.');
  }
  return parsed;
}

function assertValidInput(input: SeedUserInput): void {
  const username = usernameValidation.safeParse(input.username);
  if (!username.success) {
    throw new Error(
      `Invalid SEED username "${input.username}": ${username.error.issues[0]?.message}`
    );
  }

  const email = emailValidation.safeParse(input.email);
  if (!email.success) {
    throw new Error(
      `Invalid email for "${input.username}": ${email.error.issues[0]?.message}`
    );
  }

  const password = passwordValidation.safeParse(input.password);
  if (!password.success) {
    throw new Error(
      `Seed password for "${input.username}" is too weak: ${password.error.issues[0]?.message}`
    );
  }
}

async function upsertUser(input: SeedUserInput): Promise<void> {
  assertValidInput(input);

  const email = input.email.toLowerCase().trim();
  const hashedPassword = await bcrypt.hash(input.password, 10);

  const usernameOwner = await UserModel.findOne({
    username: input.username,
  }).select("email");

  if (usernameOwner && usernameOwner.email.toLowerCase() !== email) {
    throw new Error(
      `Username "${input.username}" is already used by another account.`
    );
  }

  const existing = await UserModel.findOne({ email });

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin =
    process.env.SEED_ADMIN === "true" || adminEmails.includes(email);
  const updates: Record<string, unknown> = {
    ...(isAdmin ? { role: "admin" as const } : {}),
    username: input.username,
    email,
    password: hashedPassword,
    provider: "credentials",
    isVerified: true,
    emailVerifiedAt: new Date(),
    isAcceptingMessages: true,
    name: input.name ?? input.username,
  };

  if (input.messages && input.messages.length > 0) {
    updates.messages = input.messages.map((content) => ({
      content,
      createdAt: new Date(),
    }));
  }

  if (input.connections && input.connections.length > 0) {
    updates.connections = input.connections.map((username) => ({
      username,
      status: "accepted" as const,
      createdAt: new Date(),
    }));
  }

  await UserModel.findOneAndUpdate({ email }, updates, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });

  console.log(
    `  ${existing ? "updated" : "created"} user: ${input.username} <${email}>`
  );
}

async function main(): Promise<void> {
  const primaryUser: SeedUserInput = {
    username: requireEnv("SEED_USERNAME"),
    email: requireEnv("SEED_EMAIL"),
    password: requireEnv("SEED_PASSWORD"),
    name: process.env.SEED_NAME?.trim() || undefined,
    messages: parseMessages(),
    connections: parseConnections(),
  };

  const extraUsers = parseExtraUsers();

  await connectToDatabase();

  // Privacy-check fixture (Phase A): a community wish with deliberately
  // obvious fake names. `npm run check:privacy` fails if these ever leak
  // into feed/public payloads. Safe to re-run.
  const { default: WishModel } = await import(
    "../src/modules/wishes/wish.model"
  );
  const { randomUUID } = await import("node:crypto");
  await WishModel.findOneAndUpdate(
    { wishId: "privacy-check-fixture" },
    {
      $set: {
        recipientName: "TestRecipientZzqx",
        dateOfBirth: new Date("1995-01-01"),
        description: "Privacy check fixture wish. This text is safe to share.",
        relationship: "sister",
        occassion: "birthday",
        imageUrls: [],
        createdBy: "TestSenderZzqx",
        visibility: "community",
        isHiddenByReports: false,
        showRelationOnLink: false,
        includeOccasionInPublic: true,
        includePhotoInPublic: false,
        senderDisplayMode: "secret",
        lovesCount: 0,
      },
      $setOnInsert: { publicId: randomUUID(), createdAt: new Date() },
    },
    { upsert: true }
  );
  console.log("[seed] privacy-check fixture wish ready.");

  console.log("[seed] seeding users...");

  await upsertUser(primaryUser);
  for (const user of extraUsers) {
    await upsertUser({
      ...user,
      messages: user.messages ?? [],
      connections: user.connections ?? [],
    });
  }

  console.log("[seed] done.");
}

main()
  .catch((error) => {
    console.error(
      "[seed] failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
