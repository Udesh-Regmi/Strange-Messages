/** Shared constants for the auth module. */

export const AUTH_PROVIDERS = ["credentials", "google", "github"] as const;
export type AuthProviderName = (typeof AUTH_PROVIDERS)[number];

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 60 * 60 * 1000; // 1 hour
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/** Rate limits (requests per window). */
export const RATE_LIMITS = {
  signIn: { limit: 10, windowSeconds: 60 },
  signUp: { limit: 5, windowSeconds: 60 },
  verify: { limit: 10, windowSeconds: 60 },
  forgotPassword: { limit: 5, windowSeconds: 300 },
  resetPassword: { limit: 5, windowSeconds: 300 },
  checkUsername: { limit: 30, windowSeconds: 60 },
} as const;

export const AUTH_ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  verify: "/verify",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  feed: "/feed",
} as const;
