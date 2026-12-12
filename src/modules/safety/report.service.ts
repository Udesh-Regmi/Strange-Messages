import { z } from "zod";

import {
  reportReasonIds,
  reportStatuses,
  reportTargetTypes,
  safetyConfig,
  type ReportReasonId,
  type ReportStatus,
  type ReportTargetType,
} from "@/config/safety";
import { connectToDatabase } from "@/lib/database";
import Wish from "@/modules/wishes/wish.model";
import { ReplyModel, ThreadModel } from "@/modules/threads/threads.model";
import UserModel from "@/modules/user/user.model";
import { ReportModel } from "./report.model";

export const createReportSchema = z.object({
  targetType: z.enum(reportTargetTypes),
  targetId: z.string().trim().min(1).max(200),
  reason: z.enum(reportReasonIds as unknown as readonly [ReportReasonId, ...ReportReasonId[]]),
  note: z.string().trim().max(500).optional(),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

export async function countReportsForTarget(
  targetType: ReportTargetType,
  targetId: string
): Promise<number> {
  await connectToDatabase();
  return ReportModel.countDocuments({
    targetType,
    targetId,
    status: { $ne: "dismissed" },
  });
}

/** Auto-hide is count-based for every target type; wishes also get a flag (Phase 4 feed reads it). */
export async function isTargetAutoHidden(
  targetType: ReportTargetType,
  targetId: string
): Promise<boolean> {
  const count = await countReportsForTarget(targetType, targetId);
  return count >= safetyConfig.autoHideReportThreshold;
}

async function applyHiddenFlag(
  targetType: ReportTargetType,
  targetId: string,
  hidden: boolean
) {
  try {
    if (targetType === "wish") {
      // Reports may arrive keyed by publicId (public surfaces) — resolve server-side.
      await Wish.updateOne(
        { $or: [{ wishId: targetId }, { publicId: targetId }] },
        { $set: { isHiddenByReports: hidden } }
      );
    } else if (targetType === "thread") {
      await ThreadModel.updateOne({ _id: targetId }, { $set: { isHiddenByReports: hidden } });
    } else if (targetType === "reply") {
      await ReplyModel.updateOne({ _id: targetId }, { $set: { isHiddenByReports: hidden } });
    }
  } catch {
    // Target may not exist yet for future types; count-based hiding still applies.
  }
}

export async function createReport(reporterId: string, input: CreateReportInput) {
  await connectToDatabase();

  // Normalize wish targets to the share id (server-side only) so counts and
  // dedupe are consistent whether the report came from the link or public view.
  if (input.targetType === "wish") {
    const wish = await Wish.findOne({
      $or: [{ wishId: input.targetId }, { publicId: input.targetId }],
    })
      .select("wishId")
      .lean<{ wishId: string } | null>();
    if (wish) input = { ...input, targetId: wish.wishId };
  }

  const existing = await ReportModel.findOne({
    reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    status: { $in: ["open", "reviewed"] },
  }).lean();
  if (existing) {
    return { report: existing, autoHidden: await isTargetAutoHidden(input.targetType, input.targetId) };
  }

  const report = await ReportModel.create({ reporterId, ...input });
  const autoHidden = await isTargetAutoHidden(input.targetType, input.targetId);
  if (autoHidden) {
    await applyHiddenFlag(input.targetType, input.targetId, true);
  }
  return { report, autoHidden };
}

export async function listReports(status?: ReportStatus, limit = 100) {
  await connectToDatabase();
  const query = status ? { status } : {};
  const docs = await ReportModel.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    reporterId: doc.reporterId.toString(),
    targetType: doc.targetType,
    targetId: doc.targetId,
    reason: doc.reason,
    note: doc.note ?? "",
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
  }));
}

export async function getReportCounts() {
  await connectToDatabase();
  const [total, open, reviewed, actioned, dismissed] = await Promise.all([
    ReportModel.countDocuments(),
    ReportModel.countDocuments({ status: "open" }),
    ReportModel.countDocuments({ status: "reviewed" }),
    ReportModel.countDocuments({ status: "actioned" }),
    ReportModel.countDocuments({ status: "dismissed" }),
  ]);
  return { total, open, reviewed, actioned, dismissed };
}

export async function updateReportStatus(reportId: string, status: ReportStatus) {
  if (!reportStatuses.includes(status)) throw new Error("Invalid status");
  await connectToDatabase();
  const report = await ReportModel.findByIdAndUpdate(
    reportId,
    { $set: { status } },
    { returnDocument: "after" }
  );
  if (!report) throw new Error("Report not found");
  if (status === "dismissed") {
    const stillHidden = await isTargetAutoHidden(report.targetType, report.targetId);
    if (!stillHidden) await applyHiddenFlag(report.targetType, report.targetId, false);
  }
  return report;
}

export async function hideTarget(targetType: ReportTargetType, targetId: string) {
  await connectToDatabase();
  await applyHiddenFlag(targetType, targetId, true);
}

export async function restoreTarget(targetType: ReportTargetType, targetId: string) {
  await connectToDatabase();
  await applyHiddenFlag(targetType, targetId, false);
}

export async function banUser(userId: string) {
  await connectToDatabase();
  await UserModel.updateOne({ _id: userId }, { $set: { bannedAt: new Date() } });
}

export async function unbanUser(userId: string) {
  await connectToDatabase();
  await UserModel.updateOne({ _id: userId }, { $unset: { bannedAt: "" } });
}
