import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getUnreadNotificationCount,
  listNotifications,
  markNotificationRead,
  maybeCreateYearlyReminders,
} from "@/modules/notification/notification.service";
import { getCurrentUserId } from "@/modules/safety/session";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  await maybeCreateYearlyReminders(userId);
  const [notifications, unread] = await Promise.all([
    listNotifications(userId),
    getUnreadNotificationCount(userId),
  ]);
  return NextResponse.json({ success: true, notifications, unread });
}

const bodySchema = z.object({ id: z.string().optional() });

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  await markNotificationRead(userId, parsed.success ? parsed.data.id : undefined);
  return NextResponse.json({ success: true });
}
