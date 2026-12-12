import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/database";
import { getCurrentUserId } from "@/modules/safety";
import UserModel from "@/modules/user/user.model";

export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  await connectToDatabase();
  const user = await UserModel.findByIdAndUpdate(
    userId,
    { $set: { ageConfirmedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!user) {
    return NextResponse.json({ success: false, message: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({
    success: true,
    ageConfirmedAt: user.ageConfirmedAt?.toISOString() ?? null,
  });
}
