import { NextResponse } from "next/server";

import { isCurrentUserAdmin } from "@/modules/safety/session";
import {
  listVibeCardsByModeration,
  type VibeModerationStatus,
} from "@/modules/vibe-card/vibe-card.service";

export const dynamic = "force-dynamic";

const STATUSES: VibeModerationStatus[] = ["pending", "approved", "rejected"];

/** Admin moderation queue. Admins see full card data incl. uploaded photos. */
export async function GET(request: Request) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  const statusParam = new URL(request.url).searchParams.get("status") ?? "pending";
  const status = STATUSES.includes(statusParam as VibeModerationStatus)
    ? (statusParam as VibeModerationStatus)
    : "pending";
  const cards = await listVibeCardsByModeration(status);
  return NextResponse.json({ success: true, cards });
}
