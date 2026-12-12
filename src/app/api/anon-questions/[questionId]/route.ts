import { NextResponse } from "next/server";
import { z } from "zod";

import { safetyConfig } from "@/config/safety";
import {
  AskQuestionError,
  answerQuestion,
  blockSenderOfQuestion,
  deleteQuestion,
  ignoreQuestion,
  setQuestionPublic,
} from "@/modules/anon-question/anon-question.service";
import { getCurrentUserId } from "@/modules/safety/session";

const bodySchema = z.object({
  action: z.enum(["answer", "ignore", "delete", "publish", "unpublish", "block-sender"]),
  answer: z.string().trim().min(1).max(safetyConfig.limits.anonAnswer).optional(),
  isPublic: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ questionId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }
  const { questionId } = await params;
  try {
    switch (parsed.data.action) {
      case "answer":
        if (!parsed.data.answer) {
          return NextResponse.json({ success: false, message: "Write an answer first." }, { status: 400 });
        }
        await answerQuestion(questionId, userId, parsed.data.answer, Boolean(parsed.data.isPublic));
        break;
      case "ignore":
        await ignoreQuestion(questionId, userId);
        break;
      case "delete":
        await deleteQuestion(questionId, userId);
        break;
      case "publish":
        await setQuestionPublic(questionId, userId, true);
        break;
      case "unpublish":
        await setQuestionPublic(questionId, userId, false);
        break;
      case "block-sender":
        await blockSenderOfQuestion(questionId, userId);
        break;
    }
    return NextResponse.json({ success: true, message: "Done." });
  } catch (error) {
    if (error instanceof AskQuestionError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status }
      );
    }
    console.error("[anon-questions] action failed", error);
    return NextResponse.json(
      { success: false, message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
