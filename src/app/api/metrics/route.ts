import { NextResponse } from "next/server";

import { metrics } from "@/lib/metrics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Prometheus scrape endpoint. Requires `Authorization: Bearer <METRICS_TOKEN>`
 * and must be blocked at the public ingress (see docs/DEPLOY.md tunnel config).
 */
export async function GET(request: Request) {
  const token = process.env.METRICS_TOKEN;
  if (!token) {
    return NextResponse.json({ message: "Metrics disabled" }, { status: 404 });
  }
  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${token}`) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const body = await metrics.registry.metrics();
  return new NextResponse(body, {
    headers: { "Content-Type": metrics.registry.contentType },
  });
}
