import * as z from "zod";

/**
 * Startup environment validation (fail fast in staging/production).
 * Dangerous combinations are refused, e.g. load-test rate limits in production.
 */
export const appEnvSchema = z.object({
  APP_ENV: z.enum(["development", "staging", "production", "test"]).default("development"),
  NODE_ENV: z.string().optional(),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required").optional(),
  MONGODB_URI_TEST: z.string().optional(),
  NEXTAUTH_SECRET: z.string().min(16, "NEXTAUTH_SECRET must be at least 16 characters").optional(),
  NEXT_AUTH_SECRET: z.string().min(16).optional(),
  REDIS_URL: z.string().optional(),
  RATE_LIMIT_PROFILE: z.enum(["normal", "loadtest"]).default("normal"),
  METRICS_TOKEN: z.string().optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  TRUST_CLOUDFLARE_PROXY: z
    .string()
    .optional()
    .transform((v) => v === "true" || v === "1"),
  SENTRY_DSN: z.string().optional(),
});

export type AppEnv = z.infer<typeof appEnvSchema>;

let cached: AppEnv | null = null;

export function validateEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  if (cached) return cached;
  const parsed = appEnvSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}\nSee .env.example.`);
  }
  const env = parsed.data;

  if (env.APP_ENV === "production" && env.RATE_LIMIT_PROFILE === "loadtest") {
    throw new Error(
      "Refusing to start: RATE_LIMIT_PROFILE=loadtest is not allowed when APP_ENV=production.",
    );
  }
  if (env.APP_ENV === "staging" && env.RATE_LIMIT_PROFILE === "loadtest" && !env.MONGODB_URI_TEST) {
    throw new Error(
      "RATE_LIMIT_PROFILE=loadtest on staging requires MONGODB_URI_TEST (separate test database).",
    );
  }

  const strict = env.APP_ENV === "production" || env.APP_ENV === "staging";
  const missing: string[] = [];
  if (!env.MONGODB_URI && !env.MONGODB_URI_TEST) missing.push("MONGODB_URI");
  if (!env.NEXTAUTH_SECRET && !env.NEXT_AUTH_SECRET) missing.push("NEXTAUTH_SECRET");
  if (strict && missing.length > 0) {
    throw new Error(
      `Missing required environment variables for ${env.APP_ENV}:\n${missing.map((k) => `  - ${k}`).join("\n")}\nSee .env.${env.APP_ENV}.example.`,
    );
  }
  if (!strict && missing.length > 0) {
    console.warn(
      `[env] APP_ENV=${env.APP_ENV}; missing ${missing.join(", ")} — database/auth features will be unavailable until set.`,
    );
  }
  cached = env;
  return env;
}

export function appEnvironment(): AppEnv["APP_ENV"] {
  return (process.env.APP_ENV as AppEnv["APP_ENV"]) ?? "development";
}
