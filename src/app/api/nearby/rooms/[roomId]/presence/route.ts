import { NextResponse } from "next/server";
import { z } from "zod";

import { NearbyError, heartbeatPresence } from "@/modules/nearby/nearby.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ roomId: string }> };

const bodySchema = z.object({ alias: z.string().trim().min(2).max(40) });

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid alias." }, { status: 400 });
  }
  const { roomId } = await params;
  try {
    const result = await heartbeatPresence(roomId, userId, parsed.data.alias);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof NearbyError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
