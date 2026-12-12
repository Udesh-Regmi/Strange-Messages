import { NextResponse } from "next/server";
import { business, withMetrics } from "@/lib/metrics";

import {
  ThreadError,
  createReply,
  createReplySchema,
} from "@/modules/threads/threads.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ threadId: string }> };

async function POSTHandler(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in to reply." }, { status: 401 });
  }
  const limited = await enforceRateLimit("createReply", userId);
  if (limited) return limited;

  const parsed = createReplySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Please write a reply first." }, { status: 400 });
  }
  const { threadId } = await params;
  try {
    const replyId = await createReply(userId, threadId, parsed.data);
    return NextResponse.json({ success: true, replyId }, { status: 201 });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[threads] create reply failed", error);
    return NextResponse.json({ success: false, message: "Could not reply. Please try again." }, { status: 500 });
  }
}

export const POST = withMetrics("/api/threads/[threadId]/replies", POSTHandler);
