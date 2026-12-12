import mongoose, { Schema, Types } from "mongoose";

export const notificationTypes = [
  "connection_request",
  "connection_accepted",
  "question",
  "answer",
  "thread_reply",
  "wish_reply",
  "wish_delivered",
  "wish_loved",
  "wish_reminder",
  "reveal_proposal",
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export interface AppNotification {
  userId: Types.ObjectId;
  type: NotificationType;
  link?: string;
  /** Batched love count for wish_loved notifications (no names, ever). */
  count?: number;
  readAt?: Date | null;
  createdAt: Date;
}

const NotificationSchema = new Schema<AppNotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: notificationTypes, required: true },
    link: { type: String },
    count: { type: Number, default: 1, min: 1 },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NotificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, createdAt: -1 });

export const NotificationModel =
  (mongoose.models.AppNotification as mongoose.Model<AppNotification>) ||
  mongoose.model<AppNotification>("AppNotification", NotificationSchema);
