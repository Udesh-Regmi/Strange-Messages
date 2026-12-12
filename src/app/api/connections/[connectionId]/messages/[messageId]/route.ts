import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ConnectionError,
  deleteChatMessage,
} from "@/modules/connection/connection.service";
import { emitRealtime } from "@/lib/realtime-emit";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ connectionId: string; messageId: string }> };

const bodySchema = z.object({ action: z.enum(["delete-me", "delete-everyone"]) });

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { connectionId, messageId } = await params;
  try {
    await deleteChatMessage(
      connectionId,
      userId,
      messageId,
      parsed.data.action === "delete-everyone" ? "everyone" : "me"
    );
    await emitRealtime({
      room: `conversation:${connectionId}`,
      event: "chat:deleted",
      data: { connectionId, messageId, mode: parsed.data.action },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[chat] delete failed", error);
    return NextResponse.json({ success: false, message: "Could not delete that message." }, { status: 500 });
  }
}
