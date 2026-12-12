import mongoose from "mongoose";
import { env, sanitizeMongoUri } from "./env";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  // eslint-disable-next-line no-var
  var __mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache =
  global.__mongooseCache ??
  (global.__mongooseCache = { conn: null, promise: null });

const MAX_ATTEMPTS = 3;

function assertValidUri(uri: string): void {
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error(
      'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".'
    );
  }
  if (uri.includes("<") || uri.includes(">")) {
    throw new Error(
      "MONGODB_URI still contains placeholder characters. Replace it with your real connection string."
    );
  }
}

function friendlyConnectionError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);

  if (/ENOTFOUND|EAI_AGAIN|querySrv|getaddrinfo/i.test(message)) {
    return new Error(
      `Could not resolve the MongoDB host. Verify the cluster hostname in MONGODB_URI and that your current IP is allow-listed in MongoDB Atlas. Original: ${message}`
    );
  }
  if (/authentication failed|bad auth/i.test(message)) {
    return new Error(
      "MongoDB authentication failed. Check the username/password in MONGODB_URI (URL-encode special characters)."
    );
  }
  if (/timed out|Server selection/i.test(message)) {
    return new Error(
      "Timed out connecting to MongoDB. Confirm the cluster is running and network access is allowed."
    );
  }
  return new Error(message);
}

async function connectWithRetry(uri: string): Promise<typeof mongoose> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await mongoose.connect(uri, {
        bufferCommands: false,
        maxPoolSize: env.mongodbMaxPoolSize,
        serverSelectionTimeoutMS: 10_000,
        socketTimeoutMS: 45_000,
        dbName: env.mongodbDbName,
        // Keep unique indexes (username/email) in sync on first connect.
        // Set MONGODB_AUTO_INDEX=false once indexes are managed externally.
        autoIndex: process.env.MONGODB_AUTO_INDEX !== "false",
      });
    } catch (error) {
      lastError = error;
      if (attempt < MAX_ATTEMPTS) {
        const delay = attempt * 1_000;
        console.warn(
          `[db] connection attempt ${attempt} failed, retrying in ${delay}ms`,
          friendlyConnectionError(error).message
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw friendlyConnectionError(lastError);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    const uri = env.mongodbUri;
    assertValidUri(uri);

    console.info(
      `[db] connecting to ${sanitizeMongoUri(uri)} (env: ${env.nodeEnv})`
    );

    cache.promise = connectWithRetry(uri)
      .then((instance) => {
        instance.connection.on("disconnected", () => {
          console.warn("[db] MongoDB disconnected");
          cache.conn = null;
          cache.promise = null;
        });
        instance.connection.on("error", (error) => {
          console.error("[db] MongoDB error:", error.message);
        });
        console.log("[db] connected to MongoDB");
        return instance;
      })
      .catch((error) => {
        cache.promise = null;
        console.error("[db] MongoDB connection failed:", error.message);
        throw error;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

export type DatabaseHealth = {
  configured: boolean;
  connected: boolean;
  state: string;
};

export function getDatabaseHealth(): DatabaseHealth {
  const states: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
    99: "uninitialized",
  };

  return {
    configured: isDatabaseConfigured(),
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] ?? "unknown",
  };
}

export default connectToDatabase;
