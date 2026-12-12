import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDatabase } from "@/lib/database";
import { getCurrentUserId } from "@/modules/safety/session";
import UserModel from "@/modules/user/user.model";

const bodySchema = z.object({
  allowAnonQuestions: z.boolean().optional(),
  anonRequireLogin: z.boolean().optional(),
  connectionRequestPolicy: z.enum(["everyone", "shared", "nobody"]).optional(),
  name: z.string().trim().min(1).max(60).optional(),
  notificationPrefs: z
    .object({
      questions: z.boolean().optional(),
      replies: z.boolean().optional(),
      connections: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  await connectToDatabase();
  const user = await UserModel.findById(userId)
    .select("name allowAnonQuestions anonRequireLogin connectionRequestPolicy notificationPrefs ageConfirmedAt")
    .lean();
  return NextResponse.json({
    success: true,
    settings: {
      allowAnonQuestions: user?.allowAnonQuestions ?? true,
      anonRequireLogin: user?.anonRequireLogin ?? false,
      connectionRequestPolicy: user?.connectionRequestPolicy ?? "everyone",
      name: user?.name ?? "",
      notificationPrefs: user?.notificationPrefs ?? {},
      ageConfirmedAt: user?.ageConfirmedAt?.toISOString() ?? null,
    },
  });
}

export async function PATCH(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  await connectToDatabase();
  await UserModel.updateOne({ _id: userId }, { $set: parsed.data });
  return NextResponse.json({ success: true, message: "Settings saved." });
}
