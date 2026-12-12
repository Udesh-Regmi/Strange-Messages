/**
 * Centralised, lazily-evaluated environment access.
 *
 * Accessing env vars through this module keeps a single source of truth and
 * avoids crashing at import time during static analysis / builds.
 */

function optional(key: string): string | undefined {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

function required(key: string): string {
  const value = optional(key);
  if (!value) {
    throw new Error(
      `Missing required environment variable "${key}". Check your .env file.`
    );
  }
  return value;
}

export const env = {
  get nodeEnv(): string {
    return process.env.NODE_ENV ?? "development";
  },
  get isProduction(): boolean {
    return this.nodeEnv === "production";
  },
  get mongodbUri(): string {
    return required("MONGODB_URI");
  },
  get mongodbDbName(): string | undefined {
    return optional("MONGODB_DB");
  },
  get mongodbMaxPoolSize(): number {
    const raw = optional("MONGODB_MAX_POOL_SIZE");
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
  },
  get nextAuthSecret(): string {
    const secret =
      optional("NEXTAUTH_SECRET") ?? optional("NEXT_AUTH_SECRET");
    if (secret) return secret;
    if (this.isProduction) {
      throw new Error(
        "NEXTAUTH_SECRET is required in production. Generate one with `openssl rand -base64 32`."
      );
    }
    return "dev-only-insecure-secret-change-me";
  },
  get nextAuthUrl(): string | undefined {
    return optional("NEXTAUTH_URL");
  },
  get redisUrl(): string | undefined {
    return optional("REDIS_URL");
  },
  /** Base URL of the standalone realtime service (server-to-server emit). */
  get realtimeUrl(): string | undefined {
    return optional("REALTIME_URL");
  },
  get realtimeInternalSecret(): string | undefined {
    return optional("REALTIME_INTERNAL_SECRET") ?? this.nextAuthSecret;
  },
  /** Public URL browsers use to reach the realtime service. */
  get realtimePublicUrl(): string | undefined {
    return optional("NEXT_PUBLIC_REALTIME_URL");
  },
  get appUrl(): string {
    return (
      optional("NEXTAUTH_URL") ??
      optional("NEXT_PUBLIC_APP_URL") ??
      (optional("VERCEL_URL") ? `https://${optional("VERCEL_URL")}` : undefined) ??
      "http://localhost:3000"
    );
  },
  get google(): { clientId?: string; clientSecret?: string } {
    return {
      clientId: optional("GOOGLE_CLIENT_ID"),
      clientSecret: optional("GOOGLE_CLIENT_SECRET"),
    };
  },
  get email(): { user?: string; pass?: string; from?: string } {
    return {
      user: optional("EMAIL_USER"),
      pass: optional("EMAIL_PASS"),
      from: optional("EMAIL_FROM") ?? optional("EMAIL_USER"),
    };
  },
};

export function isGoogleOAuthEnabled(): boolean {
  const { clientId, clientSecret } = env.google;
  return Boolean(clientId && clientSecret);
}

/** Google is the only OAuth provider (Phase: Google-only sign-in). */
export function getEnabledOAuthProviders(): Array<"google"> {
  const providers: Array<"google"> = [];
  if (isGoogleOAuthEnabled()) providers.push("google");
  return providers;
}

/**
 * Returns a log-safe representation of a Mongo connection string.
 * Credentials and query params are stripped so they never reach logs.
 */
export function sanitizeMongoUri(uri: string): string {
  try {
    const withProtocol = uri.replace(/^mongodb(\+srv)?:\/\//, "https://");
    const parsed = new URL(withProtocol);
    const database = parsed.pathname.replace(/^\//, "") || "(default)";
    return `${parsed.hostname}/${database}`;
  } catch {
    return "(invalid MongoDB URI)";
  }
}
