import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getActiveMutesFor,
  getCurrentUserId,
  muteTarget,
  unmuteTarget,
} from "@/modules/safety";
import { muteTargetTypes } from "@/modules/safety/mute.model";

const bodySchema = z.object({
  targetType: z.enum(muteTargetTypes),
  targetId: z.string().trim().min(1).max(200),
  action: z.enum(["mute", "unmute"]),
  expiresAt: z.string().datetime().optional(),
});

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const mutes = await getActiveMutesFor(userId);
  return NextResponse.json({
    success: true,
    mutes: mutes.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
      expiresAt: m.expiresAt?.toISOString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { targetType, targetId, action, expiresAt } = parsed.data;
  if (action === "mute") {
    await muteTarget(userId, targetType, targetId, expiresAt ? new Date(expiresAt) : null);
  } else {
    await unmuteTarget(userId, targetType, targetId);
  }
  return NextResponse.json({ success: true, message: "Done." });
}
