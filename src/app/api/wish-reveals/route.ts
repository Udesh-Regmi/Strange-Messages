import { NextResponse } from "next/server";
import * as z from "zod";

import { business } from "@/lib/metrics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const revealSchema = z.object({
  audience: z.enum(["link", "public"]),
});

/** Fired by WishExperience when a reveal completes (skip or finale). Counting only. */
export async function POST(request: Request) {
  const parsed = revealSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }
  business.wishRevealCompleted();
  return NextResponse.json({ success: true });
}
