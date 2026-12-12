import { NextResponse } from "next/server";
import { business, withMetrics } from "@/lib/metrics";
import { z } from "zod";

import {
  ThreadError,
  deleteThread,
  getThreadDetail,
  setThreadLocked,
} from "@/modules/threads/threads.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ threadId: string }> };

async function GETHandler(_request: Request, { params }: RouteContext) {
  const viewerId = await getCurrentUserId();
  if (!viewerId) {
    return NextResponse.json({ success: false, message: "Please sign in to view threads." }, { status: 401 });
  }
  const { threadId } = await params;
  const detail = await getThreadDetail(threadId, viewerId);
  if (!detail) {
    return NextResponse.json({ success: false, message: "Thread not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true, ...detail });
}

const patchSchema = z.object({ locked: z.boolean() });

async function PATCHHandler(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { threadId } = await params;
  try {
    const locked = await setThreadLocked(threadId, userId, parsed.data.locked);
    return NextResponse.json({ success: true, locked });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { threadId } = await params;
  try {
    await deleteThread(threadId, userId);
    return NextResponse.json({ success: true, message: "Deleted." });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}

export const GET = withMetrics("/api/threads/[threadId]", GETHandler);
export const PATCH = withMetrics("/api/threads/[threadId]", PATCHHandler);
export const DELETE = withMetrics("/api/threads/[threadId]", DELETEHandler);
