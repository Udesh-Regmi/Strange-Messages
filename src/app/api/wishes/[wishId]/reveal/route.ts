import { NextResponse } from "next/server";

import { revealSender } from "@/modules/wishes/wish.service";
import { getCurrentSession } from "@/modules/safety/session";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ wishId: string }> };

/** Owner reveals their name on a secret-sender wish (Phase F3). */
export async function POST(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  const username = (session?.user as { username?: string } | undefined)?.username;
  if (!session?.user || !username) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { wishId } = await params;
  const result = await revealSender(wishId, username);
  if (!result.ok) {
    const status = result.message === "Wish not found." ? 404 : 403;
    return NextResponse.json({ success: false, message: result.message }, { status });
  }
  return NextResponse.json({ success: true, message: result.message });
}
