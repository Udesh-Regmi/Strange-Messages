import { z } from "zod";

import { copy } from "@/config/copy";
import { donationConfig } from "@/config/site";
import { connectToDatabase } from "@/lib/database";
import { SiteSettingsModel } from "./site-settings.model";

/** Public shape: exactly what the support page + brand need. No admin data. */
export type PublicSiteSettings = {
  siteName: string;
  support: {
    name: string;
    id: string;
    qrImageUrl: string;
    note: string;
  };
};

export function defaultSiteSettings(): PublicSiteSettings {
  return {
    siteName: copy.brand.name,
    support: {
      name: donationConfig.esewa.accountName,
      id: donationConfig.esewa.accountId,
      qrImageUrl: donationConfig.esewa.qrImageUrl,
      note: donationConfig.esewa.note,
    },
  };
}

/** DB settings merged over env/code defaults. Never throws. */
export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  const defaults = defaultSiteSettings();
  try {
    await connectToDatabase();
    const doc = await SiteSettingsModel.findOne({ key: "main" }).lean();
    if (!doc) return defaults;
    return {
      siteName: doc.siteName || defaults.siteName,
      support: {
        name: doc.supportName || defaults.support.name,
        id: doc.supportId || defaults.support.id,
        qrImageUrl: doc.supportQrImageUrl || defaults.support.qrImageUrl,
        note: doc.supportNote || defaults.support.note,
      },
    };
  } catch {
    return defaults;
  }
}

export const siteSettingsInputSchema = z.object({
  siteName: z.string().trim().min(2).max(40),
  supportName: z.string().trim().min(1).max(60),
  supportId: z
    .string()
    .trim()
    .min(3)
    .max(20)
    .regex(/^[0-9+\-\s]+$/, "Use the eSewa mobile/account number only."),
  supportQrImageUrl: z.string().trim().url().optional().or(z.literal("")),
  supportNote: z.string().trim().max(200).optional(),
});
export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;

export async function updateSiteSettings(
  adminUserId: string,
  input: SiteSettingsInput,
): Promise<PublicSiteSettings> {
  await connectToDatabase();
  await SiteSettingsModel.findOneAndUpdate(
    { key: "main" },
    {
      $set: {
        key: "main",
        siteName: input.siteName,
        supportName: input.supportName,
        supportId: input.supportId,
        supportQrImageUrl: input.supportQrImageUrl || undefined,
        supportNote: input.supportNote || undefined,
        updatedByUserId: adminUserId,
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  return getPublicSiteSettings();
}
