import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/database";
import { ConnectionModel } from "@/modules/connection/connection.model";
import { nearbyConfig } from "@/config/nearby";
import { getCurrentUserId } from "@/modules/safety/session";
import UserModel from "@/modules/user/user.model";

/**
 * Membership check called by the realtime service before a socket joins a
 * channel. The socket service forwards the caller's NextAuth cookie.
 */
export async function GET(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ allowed: false }, { status: 401 });
  }
  const channel = new URL(request.url).searchParams.get("channel") ?? "";
  const [kind, id] = channel.split(":");

  if (kind === "conversation" && id) {
    // Conversations are keyed by connection id in our emit channels.
    await connectToDatabase();
    const connection = await ConnectionModel.findById(id)
      .select("userA userB status")
      .lean();
    const allowed = Boolean(
      connection &&
        connection.status === "active" &&
        [connection.userA.toString(), connection.userB.toString()].includes(userId)
    );
    return NextResponse.json({ allowed });
  }

  if (kind === "room" && id) {
    if (!nearbyConfig.enabled) return NextResponse.json({ allowed: false });
    await connectToDatabase();
    const user = await UserModel.findById(userId).select("ageConfirmedAt").lean();
    return NextResponse.json({ allowed: Boolean(user?.ageConfirmedAt) });
  }

  return NextResponse.json({ allowed: false });
}
