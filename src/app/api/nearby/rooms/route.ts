import { NextResponse } from "next/server";

import { NearbyError, listRooms } from "@/modules/nearby/nearby.service";
import { nearbyConfig } from "@/config/nearby";
import { getCurrentUserId } from "@/modules/safety/session";

export async function GET() {
  if (!nearbyConfig.enabled) {
    return NextResponse.json({ success: true, enabled: false, rooms: [], myAreaId: null });
  }
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  try {
    const { rooms, myAreaId } = await listRooms(userId);
    return NextResponse.json({ success: true, enabled: true, rooms, myAreaId });
  } catch (error) {
    if (error instanceof NearbyError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
