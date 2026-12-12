import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDatabase } from "@/lib/database";
import {
  blockUser,
  getBlockedListFor,
  getCurrentUserId,
  getHiddenUserIdsFor,
  unblockUser,
} from "@/modules/safety";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const [blocked, hiddenIds] = await Promise.all([
    getBlockedListFor(userId),
    getHiddenUserIdsFor(userId),
  ]);
  return NextResponse.json({
    success: true,
    blocked: blocked.map((b) => ({
      blockedId: b.blockedId,
      createdAt: b.createdAt.toISOString(),
    })),
    hiddenUserIds: hiddenIds,
  });
}

const bodySchema = z.object({
  blockedId: z.string().min(1),
  action: z.enum(["block", "unblock"]),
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
  await connectToDatabase();
  if (parsed.data.action === "block") {
    await blockUser(userId, parsed.data.blockedId);
  } else {
    await unblockUser(userId, parsed.data.blockedId);
  }
  return NextResponse.json({ success: true, message: "Done." });
}
