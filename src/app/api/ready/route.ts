import { NextResponse } from "next/server";

import { connectToDatabase, getDatabaseHealth } from "@/lib/database";
import { getRedis, isRedisEnabled } from "@/lib/redis";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** Readiness: Mongo + Redis (when enabled). 200 only when dependencies are up. */
export async function GET() {
  try {
    await Promise.race([
      connectToDatabase(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("db connect timeout")), 5000)),
    ]);
  } catch {
    // surfaced below as not-ready
  }
  const database = getDatabaseHealth();

  let redis: "disabled" | "up" | "down" = "disabled";
  if (isRedisEnabled()) {
    const client = getRedis();
    try {
      redis = client && (await client.ping()) === "PONG" ? "up" : "down";
    } catch {
      redis = "down";
    }
  }

  const ready = database.connected && redis !== "down";
  if (!ready) logger.warn({ database: database.state, redis }, "ready check failed");
  return NextResponse.json(
    {
      status: ready ? "ready" : "not-ready",
      database,
      redis,
      timestamp: new Date().toISOString(),
    },
    { status: ready ? 200 : 503 },
  );
}
