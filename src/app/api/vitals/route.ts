import { NextResponse } from "next/server";
import * as z from "zod";

import { metrics } from "@/lib/metrics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const vitalsSchema = z.object({
  name: z.enum(["LCP", "INP", "CLS", "TTFB"]),
  value: z.number().finite().min(0).max(600),
  route: z.string().trim().min(1).max(80),
  device: z.enum(["mobile", "desktop"]).default("desktop"),
});

/** Web-vitals ingest: histograms by route TEMPLATE + device. No personal data. */
export async function POST(request: Request) {
  const parsed = vitalsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid input" }, { status: 400 });
  }
  const { name, value, route, device } = parsed.data;
  metrics.vitals[name].observe({ route, device }, value);
  return NextResponse.json({ success: true });
}
