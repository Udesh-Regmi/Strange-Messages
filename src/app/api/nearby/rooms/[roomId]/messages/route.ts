import { NextResponse } from "next/server";
import { z } from "zod";

import { nearbyConfig } from "@/config/nearby";
import { emitRealtime } from "@/lib/realtime-emit";
import {
  NearbyError,
  listRoomMessages,
  postRoomMessage,
} from "@/modules/nearby/nearby.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ roomId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { roomId } = await params;
  try {
    const result = await listRoomMessages(roomId, userId);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof NearbyError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}

const sendSchema = z.object({
  alias: z.string().trim().min(2).max(40),
  colorSeed: z.number().int().min(0).max(100000),
  text: z.string().trim().min(1).max(nearbyConfig.maxMessageLength),
});

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const limited = await enforceRateLimit(
    "roomMessage",
    `${userId}:${(await params).roomId}`
  );
  if (limited) return limited;

  const parsed = sendSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Write a short message first." }, { status: 400 });
  }
  const { roomId } = await params;
  try {
    const message = await postRoomMessage({
      roomId,
      userId,
      alias: parsed.data.alias,
      colorSeed: parsed.data.colorSeed,
      text: parsed.data.text,
    });
    await emitRealtime({
      room: `room:${roomId}`,
      event: "room:message",
      data: message,
    });
    return NextResponse.json({ success: true, message }, { status: 201 });
  } catch (error) {
    if (error instanceof NearbyError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[nearby] post failed", error);
    return NextResponse.json({ success: false, message: "Could not send. Please try again." }, { status: 500 });
  }
}
