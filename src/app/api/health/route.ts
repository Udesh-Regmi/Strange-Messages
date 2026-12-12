import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness only: process is up. No dependencies, always 200 (Docker/Playwright healthchecks). */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
