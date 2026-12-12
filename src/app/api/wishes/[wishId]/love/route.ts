import { NextResponse } from "next/server";

import { wishFeatures } from "@/config/celebrations";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";
import { toggleLove } from "@/modules/wish-love/wish-love.service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ wishId: string }> };

/** Toggle love for a wish (share id or public id both resolve server-side). */
export async function POST(request: Request, { params }: RouteContext) {
  if (!wishFeatures.loves) {
    return NextResponse.json({ success: false, message: "Loves are turned off." }, { status: 503 });
  }
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in to love a wish.", requiresAuth: true }, { status: 401 });
  }
  const limited = await enforceRateLimit("love", userId);
  if (limited) return limited;

  const { wishId } = await params;
  const result = await toggleLove(wishId, userId);
  if (!result) {
    return NextResponse.json({ success: false, message: "Wish not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true, loved: result.loved, lovesCount: result.lovesCount });
}
