import { NextResponse } from "next/server";
import { z } from "zod";

import { getClientIp } from "@/lib/rate-limit";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";
import {
  WishReplyError,
  postWishReply,
} from "@/modules/wish-reply/wish-reply.service";


type RouteContext = { params: Promise<{ wishId: string }> };

const bodySchema = z.object({
  text: z.string().trim().min(1).max(500),
});

export async function POST(request: Request, { params }: RouteContext) {
  const { wishId } = await params;
  const fromUserId = await getCurrentUserId();
  const senderKey = fromUserId ?? `ip:${getClientIp(request)}`;
  const limited = await enforceRateLimit("askQuestion", `${senderKey}:wish:${wishId}`);
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Write a short note first." }, { status: 400 });
  }
  try {
    const result = await postWishReply({ wishId, fromUserId, text: parsed.data.text });
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof WishReplyError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[wish-replies] post failed", error);
    return NextResponse.json({ success: false, message: "Could not send that. Please try again." }, { status: 500 });
  }
}
