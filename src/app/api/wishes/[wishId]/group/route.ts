import { NextResponse } from "next/server";
import { z } from "zod";

import { wishFeatures } from "@/config/celebrations";
import { getCurrentSession } from "@/modules/safety/session";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getClientIp } from "@/lib/rate-limit";
import {
  addGroupMessage,
  listGroupMessages,
} from "@/modules/group-wish/group-wish.service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ wishId: string }> };

const bodySchema = z.object({
  text: z.string().trim().min(1).max(500),
  anonymous: z.boolean().default(true),
});

export async function GET(_request: Request, { params }: RouteContext) {
  const { wishId } = await params;
  const session = await getCurrentSession();
  const username = (session?.user as { username?: string } | undefined)?.username ?? null;
  const messages = await listGroupMessages(wishId, username);
  return NextResponse.json({ success: true, messages });
}

export async function POST(request: Request, { params }: RouteContext) {
  if (!wishFeatures.groupWish) {
    return NextResponse.json({ success: false, message: "Group wishes are turned off." }, { status: 503 });
  }
  const { wishId } = await params;
  const session = await getCurrentSession();
  const user = session?.user as { _id?: string; username?: string } | undefined;
  const userId = user?._id ?? null;
  const senderKey = userId ?? `ip:${getClientIp(request)}`;
  const limited = await enforceRateLimit("askQuestion", `${senderKey}:groupwish:${wishId}`);
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Write a short message first." }, { status: 400 });
  }

  const result = await addGroupMessage({
    wishId,
    authorUserId: userId,
    authorLabel: user?.username ?? null,
    anonymous: parsed.data.anonymous || !userId,
    text: parsed.data.text,
  });
  if (!result.ok) {
    return NextResponse.json({ success: false, message: result.message }, { status: 400 });
  }
  return NextResponse.json({ success: true, message: result.message });
}
