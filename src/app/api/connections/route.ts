import { NextResponse } from "next/server";
import { z } from "zod";

import { connectionConfig } from "@/config/connections";
import { allIcebreakers } from "@/config/icebreakers";
import {
  ConnectionError,
  getSuggestions,
  listConnections,
  sendConnectionRequest,
} from "@/modules/connection/connection.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

async function requireUser() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { error: NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 }) };
  }
  return { userId };
}

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const params = new URL(request.url).searchParams;
  const tab = params.get("tab");
  try {
    if (tab === "suggestions") {
      const result = await getSuggestions(auth.userId!, {
        area: params.get("area") ?? undefined,
        interest: params.get("interest") ?? undefined,
        lookingFor: params.get("lookingFor") ?? undefined,
      });
      return NextResponse.json({ success: true, ...result });
    }
    if (tab === "received" || tab === "sent" || tab === "connected") {
      const connections = await listConnections(auth.userId!, tab);
      return NextResponse.json({ success: true, connections });
    }
    return NextResponse.json({ success: false, message: "Invalid tab." }, { status: 400 });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[connections] list failed", error);
    return NextResponse.json({ success: false, message: "Something went wrong." }, { status: 500 });
  }
}

const createSchema = z.object({
  targetId: z.string().min(1),
  icebreakerId: z.string().refine((id) => allIcebreakers.some((i) => i.id === id), "Pick an opener."),
  note: z.string().trim().max(connectionConfig.maxNoteLength).optional(),
});

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const limited = await enforceRateLimit("connectionRequest", auth.userId!);
  if (limited) return limited;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Please pick an opener." }, { status: 400 });
  }
  try {
    const connectionId = await sendConnectionRequest({
      senderId: auth.userId!,
      targetId: parsed.data.targetId,
      icebreakerId: parsed.data.icebreakerId,
      note: parsed.data.note,
    });
    return NextResponse.json({ success: true, connectionId }, { status: 201 });
  } catch (error) {
    if (error instanceof ConnectionError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error("[connections] create failed", error);
    return NextResponse.json({ success: false, message: "Could not send that request." }, { status: 500 });
  }
}
