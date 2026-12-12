import { NextResponse } from "next/server";
import { z } from "zod";

import { copy } from "@/config/copy";
import { safetyConfig } from "@/config/safety";
import { getClientIp } from "@/lib/rate-limit";
import {
  AskQuestionError,
  askQuestion,
  getInboxFor,
} from "@/modules/anon-question/anon-question.service";
import { enforceRateLimit } from "@/modules/safety/rate-limit.service";
import { getCurrentUserId } from "@/modules/safety/session";

const askSchema = z.object({
  toUserId: z.string().min(1),
  text: z.string().trim().min(1).max(safetyConfig.limits.anonQuestion),
});

export async function POST(request: Request) {
  const parsed = askSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: `Keep questions under ${safetyConfig.limits.anonQuestion} characters.` },
      { status: 400 }
    );
  }

  const fromUserId = await getCurrentUserId();
  const senderKey = fromUserId ?? `ip:${getClientIp(request)}`;
  const limited = await enforceRateLimit(
    "askQuestion",
    `${senderKey}:${parsed.data.toUserId}`
  );
  if (limited) return limited;

  try {
    const result = await askQuestion({
      toUserId: parsed.data.toUserId,
      fromUserId,
      text: parsed.data.text,
    });
    return NextResponse.json({
      success: true,
      message: copy.askAnonymous.sentBody,
      masked: result.masked,
    });
  } catch (error) {
    if (error instanceof AskQuestionError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status }
      );
    }
    console.error("[anon-questions] ask failed", error);
    return NextResponse.json(
      { success: false, message: copy.askAnonymous.failedBody },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const box = new URL(request.url).searchParams.get("box");
  if (box !== "inbox") {
    return NextResponse.json({ success: false, message: "Invalid box." }, { status: 400 });
  }
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const questions = await getInboxFor(userId);
  return NextResponse.json({ success: true, questions });
}
