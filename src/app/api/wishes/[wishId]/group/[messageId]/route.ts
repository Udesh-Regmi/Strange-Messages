import { NextResponse } from "next/server";
import { z } from "zod";

import { moderateGroupMessage } from "@/modules/group-wish/group-wish.service";
import { getCurrentSession } from "@/modules/safety/session";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ wishId: string; messageId: string }> };

const bodySchema = z.object({ action: z.enum(["approved", "rejected"]) });

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  const username = (session?.user as { username?: string } | undefined)?.username;
  if (!session?.user || !username) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid action." }, { status: 400 });
  }
  const { messageId } = await params;
  const result = await moderateGroupMessage(messageId, username, parsed.data.action);
  if (!result.ok) {
    return NextResponse.json({ success: false, message: result.message }, { status: 403 });
  }
  return NextResponse.json({ success: true, message: result.message });
}
