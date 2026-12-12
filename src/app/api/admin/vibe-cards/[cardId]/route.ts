import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUserId, isCurrentUserAdmin } from "@/modules/safety/session";
import { setVibeModeration } from "@/modules/vibe-card/vibe-card.service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["approve", "reject"]),
});

type RouteContext = { params: Promise<{ cardId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  const adminId = await getCurrentUserId();
  if (!adminId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { cardId } = await params;
  const ok = await setVibeModeration(
    cardId,
    parsed.data.action === "approve" ? "approved" : "rejected",
    adminId,
  );
  if (!ok) {
    return NextResponse.json({ success: false, message: "Card not found." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
