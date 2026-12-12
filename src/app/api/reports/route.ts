import { NextResponse } from "next/server";
import { business, withMetrics } from "@/lib/metrics";

import { copy } from "@/config/copy";
import {
  createReport,
  createReportSchema,
  enforceRateLimit,
  filterForFeature,
  getCurrentUserId,
} from "@/modules/safety";

async function POSTHandler(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ success: false, message: "Please sign in to report." }, { status: 401 });
  }

  const limited = await enforceRateLimit("report", userId);
  if (limited) return limited;

  const parsed = createReportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Please pick a reason and try again." },
      { status: 400 }
    );
  }

  const note = parsed.data.note
    ? filterForFeature("report", parsed.data.note)
    : null;

  const { autoHidden } = await createReport(userId, {
    ...parsed.data,
    note: note?.text || undefined,
  });

  business.report();
  return NextResponse.json({
    success: true,
    message: copy.report.successBody,
    autoHidden,
    masked: Boolean(note?.matchedWords.length),
  });
}

export const POST = withMetrics("/api/reports", POSTHandler);
