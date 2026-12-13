import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkFormRateLimit,
  checkLoginRateLimit,
  checkRateLimit,
  getClientIp,
  rateLimitHeaders,
  resetRateLimiter,
} from "@/lib/rate-limit";

describe("rate-limit — sliding window & isolation", () => {
  beforeEach(() => {
    resetRateLimiter();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    resetRateLimiter();
  });

  it("allows up to limit requests and blocks the next with Retry-After", () => {
    const opts = { bucket: "test-form", key: "192.0.2.10", limit: 3, windowMs: 60_000 };

    const r1 = checkRateLimit(opts);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);
    expect(r1.limit).toBe(3);

    const r2 = checkRateLimit(opts);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(opts);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = checkRateLimit(opts);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.retryAfterSeconds).toBe(60);

    const headers = rateLimitHeaders(r4);
    expect(headers["X-RateLimit-Limit"]).toBe("3");
    expect(headers["X-RateLimit-Remaining"]).toBe("0");
    expect(headers["Retry-After"]).toBe("60");

    const okHeaders = rateLimitHeaders(r1);
    expect(okHeaders["X-RateLimit-Limit"]).toBe("3");
    expect(okHeaders["X-RateLimit-Remaining"]).toBe("2");
    expect(okHeaders["Retry-After"]).toBeUndefined();
  });

  it("keeps different buckets and different IPs completely independent", () => {
    for (let i = 0; i < 2; i++) {
      expect(
        checkRateLimit({ bucket: "contact", key: "10.0.0.1", limit: 2, windowMs: 60_000 }).allowed
      ).toBe(true);
    }
    expect(
      checkRateLimit({ bucket: "contact", key: "10.0.0.1", limit: 2, windowMs: 60_000 }).allowed
    ).toBe(false);

    // Different IP in same bucket is unaffected
    expect(
      checkRateLimit({ bucket: "contact", key: "10.0.0.2", limit: 2, windowMs: 60_000 }).allowed
    ).toBe(true);

    // Same IP in different bucket is unaffected
    expect(
      checkRateLimit({ bucket: "reservations", key: "10.0.0.1", limit: 2, windowMs: 60_000 })
        .allowed
    ).toBe(true);
  });

  it("slides the window and allows requests once older timestamps expire", () => {
    const opts = { bucket: "sliding", key: "10.0.0.5", limit: 2, windowMs: 10_000 };

    expect(checkRateLimit(opts).allowed).toBe(true); // t = 0
    vi.advanceTimersByTime(4_000);
    expect(checkRateLimit(opts).allowed).toBe(true); // t = 4s
    expect(checkRateLimit(opts).allowed).toBe(false); // t = 4s (blocked)

    // Advance to t = 10.001s -> first request (t = 0) expired, second (t = 4s) still in window
    vi.advanceTimersByTime(6_001);
    const next = checkRateLimit(opts);
    expect(next.allowed).toBe(true);
    expect(next.remaining).toBe(0);

    // Immediately another request should block with ~4s retryAfter
    const blocked = checkRateLimit(opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(3);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(4);
  });

  it("resets all rate-limit state via resetRateLimiter()", () => {
    const opts = { bucket: "reset-test", key: "10.0.0.9", limit: 1, windowMs: 60_000 };
    expect(checkRateLimit(opts).allowed).toBe(true);
    expect(checkRateLimit(opts).allowed).toBe(false);

    resetRateLimiter();
    expect(checkRateLimit(opts).allowed).toBe(true);
  });

  it("extracts client IP from x-forwarded-for or x-real-ip", () => {
    const reqForwarded = new Request("http://localhost/api/contact", {
      headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
    });
    expect(getClientIp(reqForwarded)).toBe("203.0.113.1");

    const reqReal = new Request("http://localhost/api/contact", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(getClientIp(reqReal)).toBe("198.51.100.7");

    const reqDefault = new Request("http://localhost/api/contact");
    expect(getClientIp(reqDefault)).toBe("127.0.0.1");
  });

  it("enforces default form (5/10m) and login (10/15m) policies", () => {
    const formReq = new Request("http://localhost/api/room-enquiries", {
      headers: { "x-forwarded-for": "198.51.100.42" },
    });
    for (let i = 0; i < 5; i++) {
      expect(checkFormRateLimit(formReq, "room-enquiries").allowed).toBe(true);
    }
    const formBlocked = checkFormRateLimit(formReq, "room-enquiries");
    expect(formBlocked.allowed).toBe(false);
    expect(formBlocked.limit).toBe(5);

    const loginReq = new Request("http://localhost/api/admin/auth/login", {
      headers: { "x-forwarded-for": "198.51.100.43" },
    });
    for (let i = 0; i < 10; i++) {
      expect(checkLoginRateLimit(loginReq).allowed).toBe(true);
    }
    const loginBlocked = checkLoginRateLimit(loginReq);
    expect(loginBlocked.allowed).toBe(false);
    expect(loginBlocked.limit).toBe(10);
  });
});
