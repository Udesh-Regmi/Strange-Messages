import mongoose, { Schema, Types } from "mongoose";

/** Singleton document holding admin-controlled site settings (key: "main"). */
export interface SiteSettings {
  key: string;
  siteName: string;
  supportName: string;
  /** eSewa account id / mobile number shown on the support page. */
  supportId: string;
  supportQrImageUrl?: string;
  supportNote?: string;
  updatedByUserId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<SiteSettings>(
  {
    key: { type: String, required: true, unique: true },
    siteName: { type: String, required: true, trim: true, maxlength: 40 },
    supportName: { type: String, required: true, trim: true, maxlength: 60 },
    supportId: { type: String, required: true, trim: true, maxlength: 20 },
    supportQrImageUrl: { type: String, trim: true },
    supportNote: { type: String, trim: true, maxlength: 200 },
    updatedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export const SiteSettingsModel =
  (mongoose.models.SiteSettings as mongoose.Model<SiteSettings>) ||
  mongoose.model<SiteSettings>("SiteSettings", SiteSettingsSchema);
