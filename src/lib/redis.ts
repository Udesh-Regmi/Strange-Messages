import Redis from "ioredis";
import { env } from "@/lib/env";

/**
 * Redis connection + small cache abstraction.
 *
 * Redis is optional: when `REDIS_URL` is not configured the helpers fall back
 * to an in-process store so local development keeps working. In production a
 * shared Redis instance is required for rate limiting and cache consistency
 * across load-balanced instances.
 */

declare global {
  // eslint-disable-next-line no-var
  var __redisClient: Redis | undefined;
}

export function isRedisEnabled(): boolean {
  return Boolean(env.redisUrl);
}

export function getRedis(): Redis | null {
  const url = env.redisUrl;
  if (!url) return null;

  if (global.__redisClient) {
    return global.__redisClient;
  }

  try {
    const client = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: false,
      retryStrategy(times) {
        return Math.min(times * 200, 2000);
      },
    });

    client.on("error", (error) => {
      // Avoid crashing the process when Redis is briefly unavailable.
      console.error("[redis] connection error:", error.message);
    });

    global.__redisClient = client;
    return client;
  } catch (error) {
    console.error("[redis] failed to initialise client:", error);
    return null;
  }
}

type MemoryEntry = { value: string; expiresAt: number | null };

declare global {
  // eslint-disable-next-line no-var
  var __memoryCache: Map<string, MemoryEntry> | undefined;
}

const memory: Map<string, MemoryEntry> =
  global.__memoryCache ?? (global.__memoryCache = new Map());

function memoryGet(key: string): string | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

function memorySet(key: string, value: string, ttlSeconds?: number): void {
  memory.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  try {
    const raw = redis ? await redis.get(key) : memoryGet(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (error) {
    console.error("[cache] get failed:", error);
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds?: number
): Promise<void> {
  const redis = getRedis();
  const serialized = JSON.stringify(value);
  try {
    if (redis) {
      if (ttlSeconds) {
        await redis.set(key, serialized, "EX", ttlSeconds);
      } else {
        await redis.set(key, serialized);
      }
    } else {
      memorySet(key, serialized, ttlSeconds);
    }
  } catch (error) {
    console.error("[cache] set failed:", error);
  }
}

export async function cacheDelete(key: string): Promise<void> {
  const redis = getRedis();
  try {
    if (redis) {
      await redis.del(key);
    } else {
      memory.delete(key);
    }
  } catch (error) {
    console.error("[cache] delete failed:", error);
  }
}

/**
 * Atomically increments a counter and applies a TTL to the key.
 * Returns the current count after incrementing.
 */
export async function incrementWithTtl(
  key: string,
  ttlSeconds: number
): Promise<number> {
  const redis = getRedis();
  try {
    if (redis) {
      const result = await redis
        .multi()
        .incr(key)
        .expire(key, ttlSeconds, "NX")
        .exec();
      const count = result?.[0]?.[1];
      return typeof count === "number" ? count : Number(count) || 0;
    }

    const current = Number(memoryGet(key) ?? "0") + 1;
    memorySet(key, String(current), ttlSeconds);
    return current;
  } catch (error) {
    console.error("[cache] increment failed:", error);
    return 0;
  }
}
