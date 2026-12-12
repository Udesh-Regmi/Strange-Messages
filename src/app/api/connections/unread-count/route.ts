import { NextResponse } from "next/server";

import { getUnreadCounts } from "@/modules/connection/connection.service";
import { getCurrentUserId } from "@/modules/safety/session";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: true, pendingRequests: 0, unreadMessages: 0, total: 0 });
  }
  const counts = await getUnreadCounts(userId);
  return NextResponse.json({ success: true, ...counts });
}
