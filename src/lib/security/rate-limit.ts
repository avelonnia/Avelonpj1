import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitScope =
  | "send"
  | "reminder"
  | "export"
  | "portal_accept"
  | "auth";

const LIMITS: Record<RateLimitScope, { requests: number; window: `${number} ${"s" | "m" | "h"}` }> = {
  send: { requests: 20, window: "1 m" },
  reminder: { requests: 30, window: "1 m" },
  export: { requests: 15, window: "1 m" },
  portal_accept: { requests: 10, window: "1 m" },
  auth: { requests: 10, window: "1 m" },
};

let cachedRedis: Redis | null = null;
const limiterCache = new Map<RateLimitScope, Ratelimit>();

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url.includes("https://...")) {
    return null;
  }
  if (!cachedRedis) {
    cachedRedis = new Redis({ url, token });
  }
  return cachedRedis;
}

function getLimiter(scope: RateLimitScope): Ratelimit | null {
  const redis = getRedisClient();
  if (!redis) return null;

  const existing = limiterCache.get(scope);
  if (existing) return existing;

  const cfg = LIMITS[scope];
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(cfg.requests, cfg.window),
    prefix: `avelonn:rl:${scope}`,
    analytics: false,
  });
  limiterCache.set(scope, limiter);
  return limiter;
}

export async function enforceRateLimit(
  scope: RateLimitScope,
  identifier: string
): Promise<{ allowed: boolean; remaining: number; reset: number }> {
  const limiter = getLimiter(scope);
  if (!limiter) {
    // Allow local dev/test without Upstash credentials; production enforces Redis
    if (process.env.NODE_ENV === "production") {
      console.error(`Upstash Redis is not configured for rate limit scope: ${scope}`);
      return { allowed: false, remaining: 0, reset: Date.now() + 60_000 };
    }
    return { allowed: true, remaining: 99, reset: Date.now() + 60_000 };
  }

  const res = await limiter.limit(identifier);
  return {
    allowed: res.success,
    remaining: res.remaining,
    reset: res.reset,
  };
}
