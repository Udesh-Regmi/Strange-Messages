import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/modules/safety/session";
import {
  getRawVibeCardByUserId,
  upsertVibeCard,
  vibeCardInputSchema,
} from "@/modules/vibe-card/vibe-card.service";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const card = await getRawVibeCardByUserId(userId);
  return NextResponse.json({ success: true, card });
}

export async function PUT(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = vibeCardInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Please check the form and try again.", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  try {
    const card = await upsertVibeCard(userId, parsed.data);
    return NextResponse.json({ success: true, card });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save your card.";
    return NextResponse.json({ success: false, message }, { status: 409 });
  }
}
