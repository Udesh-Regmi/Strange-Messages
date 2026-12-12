import { NextResponse } from "next/server";

import {
  ConnectionError,
  assertAgeConfirmed,
  getIcebreakerOptions,
} from "@/modules/connection/connection.service";
import { getCurrentUserId } from "@/modules/safety/session";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  try {
    await assertAgeConfirmed(userId);
    const options = await getIcebreakerOptions(userId);
    return NextResponse.json({ success: true, options });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
