import { getRateLimitConfig } from "@/lib/env";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

type Bucket = {
  timestamps: number[];
  windowMs: number;
};

const MAX_BUCKETS = 10_000;

const globalForRateLimit = globalThis as unknown as {
  relaxRateLimitStore?: Map<string, Bucket>;
};

function getStore(): Map<string, Bucket> {
  if (!globalForRateLimit.relaxRateLimitStore) {
    globalForRateLimit.relaxRateLimitStore = new Map<string, Bucket>();
  }
  return globalForRateLimit.relaxRateLimitStore;
}

function pruneStoreIfNeeded(store: Map<string, Bucket>, now: number) {
  if (store.size <= MAX_BUCKETS) return;
  for (const [bucketKey, bucket] of store.entries()) {
    const cutoff = now - bucket.windowMs;
    const active = bucket.timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      store.delete(bucketKey);
    } else {
      bucket.timestamps = active;
    }
  }
}

export function checkRateLimit(
  namespace: string,
  key: string,
  max?: number,
  windowMs?: number
): RateLimitResult {
  const defaults = getRateLimitConfig();
  const limitMax = max ?? defaults.formMax;
  const limitWindowMs = windowMs ?? defaults.windowMs;
  const now = Date.now();
  const cutoff = now - limitWindowMs;
  const store = getStore();

  pruneStoreIfNeeded(store, now);

  const compositeKey = `${namespace}:${key || "local"}`;
  const existing = store.get(compositeKey);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= limitMax) {
    const oldest = recent[0] ?? now;
    const resetAt = oldest + limitWindowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    store.set(compositeKey, { timestamps: recent, windowMs: limitWindowMs });
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(compositeKey, { timestamps: recent, windowMs: limitWindowMs });

  const oldest = recent[0] ?? now;
  const resetAt = oldest + limitWindowMs;

  return {
    allowed: true,
    remaining: Math.max(0, limitMax - recent.length),
    resetAt,
    retryAfterSeconds: 0,
  };
}

export function clearRateLimiter(): void {
  getStore().clear();
}

type HeaderSource = Request | { headers: Headers } | Headers;

function extractHeaders(source: HeaderSource): Headers {
  if (source instanceof Headers) {
    return source;
  }
  return source.headers;
}

export function getClientIp(source: HeaderSource): string {
  const headers = extractHeaders(source);
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "local";
}
