import { incrementWithTtl } from "@/lib/redis";
import { business } from "@/lib/metrics";

export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

type RateLimitOptions = {
  key: string;
  limit: number;
  windowSeconds: number;
};

/**
 * Fixed-window rate limiter backed by Redis (or an in-memory fallback).
 * Used to protect auth endpoints (login, forgot password, OTP verification).
 */
export async function rateLimit({
  key,
  limit,
  windowSeconds,
}: RateLimitOptions): Promise<RateLimitResult> {
  const count = await incrementWithTtl(`ratelimit:${key}`, windowSeconds);
  const remaining = Math.max(0, limit - count);

  const success = count <= limit;
  if (!success) {
    try {
      business.rateLimitHit(key.split(":")[0] ?? "unknown");
    } catch {
      // metrics are best-effort
    }
  }
  return {
    success,
    limit,
    remaining,
    resetAt: Date.now() + windowSeconds * 1000,
  };
}

export function getClientIp(request: Request): string {
  const headers = request.headers;
  // Behind Cloudflare Tunnel, CF-Connecting-IP is the real client IP — but
  // only trust it when the deployment explicitly says traffic arrives via a
  // trusted tunnel (TRUST_CLOUDFLARE_PROXY=true). Otherwise anyone could
  // spoof the header. See docs/DEPLOY.md.
  if (process.env.TRUST_CLOUDFLARE_PROXY === "true" || process.env.TRUST_CLOUDFLARE_PROXY === "1") {
    const cf = headers.get("cf-connecting-ip");
    if (cf) return cf.trim();
  }
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]!.trim();
  }
  return headers.get("x-real-ip") ?? "unknown";
}
