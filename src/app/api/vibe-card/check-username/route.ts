import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/modules/safety/session";
import { isUsernameAvailable } from "@/modules/vibe-card/vibe-card.service";

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username") ?? "";
  const userId = await getCurrentUserId();
  const available = username
    ? await isUsernameAvailable(username, userId ?? undefined)
    : false;
  return NextResponse.json({ success: true, available });
}
