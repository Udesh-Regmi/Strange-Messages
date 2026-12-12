import { NextResponse } from "next/server";
import { z } from "zod";

import { threadReactionIds } from "@/config/threads";
import {
  ThreadError,
  toggleReaction,
} from "@/modules/threads/threads.service";
import { reactionTargetTypes } from "@/modules/threads/threads.model";
import { getCurrentUserId } from "@/modules/safety/session";

const bodySchema = z.object({
  targetType: z.enum(reactionTargetTypes),
  targetId: z.string().min(1),
  reactionId: z.enum(threadReactionIds as unknown as readonly [string, ...string[]]),
});

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid reaction." }, { status: 400 });
  }
  try {
    const reactions = await toggleReaction(
      userId,
      parsed.data.targetType,
      parsed.data.targetId,
      parsed.data.reactionId
    );
    return NextResponse.json({ success: true, reactions });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
