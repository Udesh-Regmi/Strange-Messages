import { NextResponse } from "next/server";
import { z } from "zod";

import { savedTargetTypes } from "@/modules/saved/saved.model";
import { listSavedResolved, toggleSaved } from "@/modules/saved/saved.service";
import { getCurrentUserId } from "@/modules/safety/session";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const resolved = await listSavedResolved(userId);
  return NextResponse.json({ success: true, ...resolved });
}

const bodySchema = z.object({
  targetType: z.enum(savedTargetTypes),
  targetId: z.string().min(1),
});

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const saved = await toggleSaved(userId, parsed.data.targetType, parsed.data.targetId);
  return NextResponse.json({ success: true, saved });
}
