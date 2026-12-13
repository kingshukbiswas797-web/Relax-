import { getEnv } from "./env";

export interface RateLimitOptions {
  bucket: string;
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
}

interface RateLimitStoreEntry {
  timestamps: number[];
  expiresAt: number;
}

declare global {
  var __relaxRateLimitStore: Map<string, RateLimitStoreEntry> | undefined;
}

const MAX_ENTRIES = 5000;

function getStore(): Map<string, RateLimitStoreEntry> {
  if (!globalThis.__relaxRateLimitStore) {
    globalThis.__relaxRateLimitStore = new Map<string, RateLimitStoreEntry>();
  }
  return globalThis.__relaxRateLimitStore;
}

function pruneStore(store: Map<string, RateLimitStoreEntry>, now: number) {
  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(k);
    }
  }
  while (store.size > MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "127.0.0.1";
}

export function checkRateLimit(options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const store = getStore();

  if (store.size >= MAX_ENTRIES) {
    pruneStore(store, now);
  }

  const compositeKey = `${options.bucket}:${options.key}`;
  const windowStart = now - options.windowMs;
  const existing = store.get(compositeKey);
  const recent = existing ? existing.timestamps.filter((t) => t > windowStart) : [];

  if (recent.length >= options.limit) {
    const oldestInWindow = recent[0] ?? now;
    const resetAt = oldestInWindow + options.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    store.set(compositeKey, { timestamps: recent, expiresAt: resetAt });
    return {
      allowed: false,
      limit: options.limit,
      remaining: 0,
      retryAfterSeconds,
      resetAt,
    };
  }

  recent.push(now);
  const resetAt = (recent[0] ?? now) + options.windowMs;
  store.set(compositeKey, { timestamps: recent, expiresAt: resetAt });

  return {
    allowed: true,
    limit: options.limit,
    remaining: Math.max(0, options.limit - recent.length),
    retryAfterSeconds: 0,
    resetAt,
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}

export function checkFormRateLimit(req: Request, bucket: string): RateLimitResult {
  const env = getEnv();
  return checkRateLimit({
    bucket,
    key: getClientIp(req),
    limit: env.RATE_LIMIT_FORM_MAX,
    windowMs: env.RATE_LIMIT_FORM_WINDOW_MS,
  });
}

export function checkLoginRateLimit(req: Request): RateLimitResult {
  const env = getEnv();
  return checkRateLimit({
    bucket: "admin-login",
    key: getClientIp(req),
    limit: env.RATE_LIMIT_LOGIN_MAX,
    windowMs: env.RATE_LIMIT_LOGIN_WINDOW_MS,
  });
}

export function resetRateLimiter(): void {
  getStore().clear();
}
