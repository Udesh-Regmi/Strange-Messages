import { NextResponse } from "next/server";

import { ThreadError, deleteReply } from "@/modules/threads/threads.service";
import { getCurrentUserId } from "@/modules/safety/session";

type RouteContext = { params: Promise<{ replyId: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const { replyId } = await params;
  try {
    await deleteReply(replyId, userId);
    return NextResponse.json({ success: true, message: "Deleted." });
  } catch (error) {
    if (error instanceof ThreadError) {
      return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    throw error;
  }
}
