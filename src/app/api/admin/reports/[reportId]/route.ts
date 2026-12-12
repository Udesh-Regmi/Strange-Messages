import { NextResponse } from "next/server";
import { z } from "zod";

import { reportStatuses } from "@/config/safety";
import {
  banUser,
  getCurrentUserId,
  hideTarget,
  isCurrentUserAdmin,
  restoreTarget,
  unbanUser,
  updateReportStatus,
} from "@/modules/safety";
import { ReportModel } from "@/modules/safety/report.model";

const bodySchema = z.object({
  status: z.enum(reportStatuses).optional(),
  action: z.enum(["hide", "restore", "ban", "unban"]).optional(),
});

type RouteContext = { params: Promise<{ reportId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  const adminId = await getCurrentUserId();
  if (!adminId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }

  const { reportId } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }

  const report = await ReportModel.findById(reportId);
  if (!report) {
    return NextResponse.json({ success: false, message: "Report not found." }, { status: 404 });
  }

  if (parsed.data.status) {
    await updateReportStatus(reportId, parsed.data.status);
  }

  switch (parsed.data.action) {
    case "hide":
      await hideTarget(report.targetType, report.targetId);
      break;
    case "restore":
      await restoreTarget(report.targetType, report.targetId);
      break;
    case "ban":
      if (report.targetType === "user") await banUser(report.targetId);
      break;
    case "unban":
      if (report.targetType === "user") await unbanUser(report.targetId);
      break;
  }

  return NextResponse.json({ success: true, message: "Updated." });
}
