import { NextResponse } from "next/server";
import { z } from "zod";

import { connectionConfig } from "@/config/connections";
import {
  ConnectionError,
  listChatMessages,
  markChatRead,
  sendChatMessage,
} from "@/modules/connection/connection.service";
import { emitRealtime } from "@/lib/realtime-emit";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ connectionId: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { connectionId } = await params;
  const search = new URL(request.url).searchParams;
  try {
    const messages = await listChatMessages(connectionId, userId, {
      before: search.get("before") ?? undefined,
      limit: Number(search.get("limit")) || 50,
    });
    return NextResponse.json({ success: true, messages });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}

const sendSchema = z.object({
  text: z.string().trim().min(1).max(connectionConfig.maxMessageLength),
});

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const limited = await enforceRateLimit("sendMessage", userId);
  if (limited) return limited;

  const parsed = sendSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Write a short message first." }, { status: 400 });
  }
  const { connectionId } = await params;
  try {
    const { message, masked, flagged } = await sendChatMessage(
      connectionId,
      userId,
      parsed.data.text
    );
    await emitRealtime({
      room: `conversation:${connectionId}`,
      event: "chat:message",
      data: { ...message, connectionId },
    });
    return NextResponse.json({ success: true, message, masked, flagged }, { status: 201 });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[chat] send failed", error);
    return NextResponse.json({ success: false, message: "Could not send. Please try again." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { action?: string } | null;
  if (body?.action !== "read") {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { connectionId } = await params;
  try {
    await markChatRead(connectionId, userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
