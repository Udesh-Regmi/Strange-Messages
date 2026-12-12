/**
 * UploadThing v6 expects `UPLOADTHING_SECRET` while newer dashboards hand out a
 * single `UPLOADTHING_TOKEN` (base64-encoded JSON containing the API key).
 * Derive the legacy secret from the token so both configuration styles work.
 */
export function ensureUploadThingSecret(): void {
  if (process.env.UPLOADTHING_SECRET?.startsWith("sk_")) {
    return;
  }

  const token = process.env.UPLOADTHING_TOKEN;
  if (!token) return;

  try {
    const decoded = JSON.parse(
      Buffer.from(token, "base64").toString("utf8")
    ) as { apiKey?: unknown; appId?: unknown };

    if (typeof decoded.apiKey === "string" && decoded.apiKey.startsWith("sk_")) {
      process.env.UPLOADTHING_SECRET = decoded.apiKey;
    }

    if (typeof decoded.appId === "string" && !process.env.UPLOADTHING_APP_ID) {
      process.env.UPLOADTHING_APP_ID = decoded.appId;
    }
  } catch {
    // Leave env untouched; UploadThing will surface a clear configuration error.
  }
}
