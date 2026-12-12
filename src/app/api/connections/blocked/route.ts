import { NextResponse } from "next/server";

import { toVibeCardView } from "@/lib/vibe";
import { getBlockedListFor } from "@/modules/safety/block.service";
import { getCurrentUserId } from "@/modules/safety/session";
import { getRawVibeCardByUserId } from "@/modules/vibe-card/vibe-card.service";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const blocked = await getBlockedListFor(userId);
  const entries = await Promise.all(
    blocked.map(async (entry) => {
      const raw = await getRawVibeCardByUserId(entry.blockedId);
      return {
        userId: entry.blockedId,
        createdAt: entry.createdAt.toISOString(),
        card: raw ? toVibeCardView(raw) : null,
      };
    })
  );
  return NextResponse.json({ success: true, blocked: entries });
}
