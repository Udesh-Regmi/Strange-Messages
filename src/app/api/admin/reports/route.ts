import { NextResponse } from "next/server";

import { reportStatuses, type ReportStatus } from "@/config/safety";
import {
  getReportCounts,
  isCurrentUserAdmin,
  listReports,
} from "@/modules/safety";

export async function GET(request: Request) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  const statusParam = new URL(request.url).searchParams.get("status");
  const status =
    statusParam && (reportStatuses as readonly string[]).includes(statusParam)
      ? (statusParam as ReportStatus)
      : undefined;
  const [reports, counts] = await Promise.all([listReports(status), getReportCounts()]);
  return NextResponse.json({ success: true, reports, counts });
}
