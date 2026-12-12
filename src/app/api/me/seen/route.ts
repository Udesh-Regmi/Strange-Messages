import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import * as z from "zod";

import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import UserModel from "@/model/User";

export const dynamic = "force-dynamic";

const seenSchema = z.object({
  key: z.string().trim().min(1).max(80),
  seen: z.boolean(),
});

async function currentUsername(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const username = (session?.user as { username?: string } | undefined)?.username;
  return username ?? null;
}

export async function GET() {
  const username = await currentUsername();
  if (!username) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const user = await UserModel.findOne({ username }).select("seenFlags").lean<{
    seenFlags?: string[];
  } | null>();
  const flags: Record<string, boolean> = {};
  for (const key of user?.seenFlags ?? []) flags[String(key)] = true;
  return NextResponse.json({ seenFlags: flags });
}

export async function PATCH(request: Request) {
  const username = await currentUsername();
  if (!username) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const parsed = seenSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }
  await connectToDatabase();
  const { key, seen } = parsed.data;
  if (seen) {
    await UserModel.updateOne({ username }, { $addToSet: { seenFlags: key } });
  } else {
    await UserModel.updateOne({ username }, { $pull: { seenFlags: key } });
  }
  return NextResponse.json({ success: true });
}
