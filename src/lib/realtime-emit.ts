import { env } from "@/lib/env";

/**
 * Server-to-server bridge: after persisting a chat/room message, the Next
 * app asks the standalone realtime service to broadcast it. Fire-and-forget
 * with a short timeout — if the socket service is down, clients fall back
 * to HTTP polling and nothing is lost.
 */
export async function emitRealtime(input: {
  room: string;
  event: string;
  data: unknown;
}): Promise<void> {
  const base = env.realtimeUrl;
  if (!base) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 800);
  try {
    await fetch(`${base.replace(/\/$/, "")}/internal/emit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-realtime-secret": env.realtimeInternalSecret ?? "",
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
  } catch {
    // Socket service unreachable: polling fallback covers delivery.
  } finally {
    clearTimeout(timer);
  }
}
