import { NextResponse } from "next/server";

import { getCurrentUserId, isCurrentUserAdmin } from "@/modules/safety/session";
import {
  getPublicSiteSettings,
  siteSettingsInputSchema,
  updateSiteSettings,
} from "@/modules/site-settings/site-settings.service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  return NextResponse.json({ success: true, settings: await getPublicSiteSettings() });
}

export async function PATCH(request: Request) {
  if (!(await isCurrentUserAdmin())) {
    return NextResponse.json({ success: false, message: "Not available." }, { status: 403 });
  }
  const adminId = await getCurrentUserId();
  if (!adminId) {
    return NextResponse.json({ success: false, message: "Please sign in." }, { status: 401 });
  }
  const parsed = siteSettingsInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Please check the fields and try again.", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const settings = await updateSiteSettings(adminId, parsed.data);
  return NextResponse.json({ success: true, settings });
}
