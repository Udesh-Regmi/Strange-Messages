import mongoose, { Schema, Types } from "mongoose";

import {
  reportReasonIds,
  reportStatuses,
  reportTargetTypes,
  type ReportReasonId,
  type ReportStatus,
  type ReportTargetType,
} from "@/config/safety";

export interface Report {
  reporterId: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReasonId;
  note?: string;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ReportSchema = new Schema<Report>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: reportTargetTypes, required: true },
    targetId: { type: String, required: true },
    reason: { type: String, enum: reportReasonIds, required: true },
    note: { type: String, maxlength: 500 },
    status: { type: String, enum: reportStatuses, default: "open" },
  },
  { timestamps: true }
);

ReportSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
ReportSchema.index({ status: 1, createdAt: -1 });
ReportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 });

export const ReportModel =
  (mongoose.models.Report as mongoose.Model<Report>) ||
  mongoose.model<Report>("Report", ReportSchema);
