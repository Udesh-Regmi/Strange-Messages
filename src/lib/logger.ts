import pino from "pino";

/**
 * Structured JSON logger (pino). Rules:
 * - never log message text, names, emails or other personal data
 * - every server log line may carry a `requestId` (see withRequestId)
 * Sentry stays off unless SENTRY_DSN is set (see docs/DEPLOY.md).
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "strange-messages" },
  formatters: {
    level: (label) => ({ level: label }),
  },
  redact: ["email", "password", "token", "secret", "*.email", "*.password"],
});

export function withRequestId(requestId: string) {
  return logger.child({ requestId });
}

/** Read or mint a request id (x-request-id header passthrough). */
export function requestIdFrom(headers: Headers): string {
  return headers.get("x-request-id") ?? crypto.randomUUID();
}
