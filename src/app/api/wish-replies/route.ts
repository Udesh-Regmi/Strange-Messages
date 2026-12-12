import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/modules/safety/session";
import { listWishRepliesFor } from "@/modules/wish-reply/wish-reply.service";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const replies = await listWishRepliesFor(userId);
  return NextResponse.json({ success: true, replies });
}
