import { NextResponse } from "next/server";
import { business, withMetrics } from "@/lib/metrics";

import {
  ThreadError,
  createThread,
  createThreadSchema,
  listThreads,
} from "@/modules/threads/threads.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

async function GETHandler(request: Request) {
  const viewerId = await getCurrentUserId();
  if (!viewerId) {
    return NextResponse.json({ success: false, message: "Please sign in to view threads." }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const threads = await listThreads({
    topic: params.get("topic") ?? undefined,
    query: params.get("q") ?? undefined,
    sort: params.get("sort") === "active" ? "active" : "new",
    viewerId,
    limit: Number(params.get("limit")) || 50,
  });
  return NextResponse.json({ success: true, threads });
}

async function POSTHandler(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in to post." }, { status: 401 });
  }
  const limited = await enforceRateLimit("createThread", userId);
  if (limited) return limited;

  const parsed = createThreadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Please check the title and body." }, { status: 400 });
  }
  try {
    const threadId = await createThread(userId, parsed.data);
    return NextResponse.json({ success: true, threadId }, { status: 201 });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[threads] create thread failed", error);
    return NextResponse.json({ success: false, message: "Could not post. Please try again." }, { status: 500 });
  }
}

export const GET = withMetrics("/api/threads", GETHandler);
export const POST = withMetrics("/api/threads", POSTHandler);
