import { NextResponse } from "next/server";
import { z } from "zod";

import { normalizeRevealLevel } from "@/lib/reveal";
import {
  ConnectionError,
  endConnection,
  getConnectionView,
  proposeReveal,
  respondToRequest,
  respondToReveal,
  stepBackReveal,
} from "@/modules/connection/connection.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ connectionId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { connectionId } = await params;
  try {
    const connection = await getConnectionView(connectionId, userId);
    return NextResponse.json({ success: true, connection });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}

const actionSchema = z.object({
  action: z.enum([
    "accept",
    "decline",
    "end",
    "propose-reveal",
    "accept-reveal",
    "decline-reveal",
    "step-back",
  ]),
  level: z.number().int().min(0).max(2).optional(),
});

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { connectionId } = await params;
  try {
    switch (parsed.data.action) {
      case "accept":
        await respondToRequest(connectionId, userId, true);
        break;
      case "decline":
        await respondToRequest(connectionId, userId, false);
        break;
      case "end":
        await endConnection(connectionId, userId);
        break;
      case "propose-reveal":
        await proposeReveal(
          connectionId,
          userId,
          normalizeRevealLevel(parsed.data.level ?? 0)
        );
        break;
      case "accept-reveal":
        await respondToReveal(connectionId, userId, true);
        break;
      case "decline-reveal":
        await respondToReveal(connectionId, userId, false);
        break;
      case "step-back":
        await stepBackReveal(
          connectionId,
          userId,
          normalizeRevealLevel(parsed.data.level ?? 0)
        );
        break;
    }
    const connection = await getConnectionView(connectionId, userId);
    return NextResponse.json({ success: true, connection });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[connections] action failed", error);
    return NextResponse.json({ success: false, message: "Something went wrong." }, { status: 500 });
  }
}
