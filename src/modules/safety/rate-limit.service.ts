import { NextResponse } from "next/server";

import { safetyConfig, type RateLimitPolicyName } from "@/config/safety";
import { rateLimit } from "@/lib/rate-limit";

export type RateLimitCheck = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  message: string;
};

/**
 * Named-policy rate limiting on top of the shared Redis/memory limiter
 * in `@/lib/rate-limit`. Policy values live in config/safety.ts.
 */
export async function checkRateLimit(
  policy: RateLimitPolicyName,
  key: string
): Promise<RateLimitCheck> {
  const config = safetyConfig.rateLimits[policy];
  const result = await rateLimit({
    key: `safety:${policy}:${key}`,
    limit: config.limit,
    windowSeconds: config.windowSeconds,
  });
  return {
    allowed: result.success,
    limit: result.limit,
    remaining: result.remaining,
    retryAfterSeconds: config.windowSeconds,
    message: config.message,
  };
}

/** Returns a friendly 429 response when limited, or null when allowed. */
export async function enforceRateLimit(
  policy: RateLimitPolicyName,
  key: string
): Promise<NextResponse | null> {
  const check = await checkRateLimit(policy, key);
  if (check.allowed) return null;
  return NextResponse.json(
    { success: false, message: check.message, retryAfterSeconds: check.retryAfterSeconds },
    {
      status: 429,
      headers: { "Retry-After": String(check.retryAfterSeconds) },
    }
  );
}

// NOTE: a `withRateLimit` route wrapper lived here with zero callers and was
// deleted. Call `enforceRateLimit(policy, key)` at the top of handlers —
// that is the adopted pattern (threads, reports, anon-questions, ...).
