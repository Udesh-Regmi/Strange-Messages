import { NextResponse } from "next/server";

import { getPublicSiteSettings } from "@/modules/site-settings/site-settings.service";

export const dynamic = "force-dynamic";

/** Public site settings (site name + support details). No admin data. */
export async function GET() {
  const settings = await getPublicSiteSettings();
  return NextResponse.json(settings, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
