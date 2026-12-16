import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, clearRateLimiter, getClientIp } from "@/lib/rate-limit";
import {
  normalizeEmail,
  normalizePhoneForDedupe,
  sanitizeNullableText,
  sanitizeStringArray,
  sanitizeText,
  sanitizeUrl,
  slugify,
} from "@/lib/sanitize";

describe("Input sanitization & normalization", () => {
  it("strips control characters, HTML tags, dangerous schemes, and normalizes whitespace", () => {
    expect(sanitizeText("  \u0000Hello\u0007  <script>bad()</script><b>Relax</b>  ")).toBe(
      "Hello bad()Relax"
    );
    expect(sanitizeText("javascript:alert(1)   data:text/html   welcome")).toBe(
      "alert(1) text/html welcome"
    );
    expect(
      sanitizeText("Line one   \r\n\r\n\r\n  Line two  ", { multiline: true })
    ).toBe("Line one\n\nLine two");
  });

  it("returns null for empty or tag-only nullable text", () => {
    expect(sanitizeNullableText(null)).toBeNull();
    expect(sanitizeNullableText(undefined)).toBeNull();
    expect(sanitizeNullableText("   <br/>  ")).toBeNull();
    expect(sanitizeNullableText("  Cottage Dining  ")).toBe("Cottage Dining");
  });

  it("sanitizes and deduplicates string arrays", () => {
    expect(
      sanitizeStringArray(["  AC Dining ", "<b>AC Dining</b>", "", "Garden Lawn"])
    ).toEqual(["AC Dining", "Garden Lawn"]);
  });

  it("allows safe http(s) and relative URLs while blocking dangerous URLs", () => {
    expect(sanitizeUrl("https://relax.example.com/rooms?a=1")).toBe(
      "https://relax.example.com/rooms?a=1"
    );
    expect(sanitizeUrl("http://127.0.0.1:3000/menu")).toBe("http://127.0.0.1:3000/menu");
    expect(sanitizeUrl("/placeholders/hero.svg")).toBe("/placeholders/hero.svg");

    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("  JaVaScRiPt:alert(1)")).toBeNull();
    expect(sanitizeUrl("vbscript:msgbox(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeUrl("file:///etc/passwd")).toBeNull();
    expect(sanitizeUrl("//evil.example.com/phish")).toBeNull();
    expect(sanitizeUrl("/bad<script>")).toBeNull();
    expect(sanitizeUrl("not a url")).toBeNull();
  });

  it("normalizes Indian phone numbers, emails, and slugs deterministically", () => {
    expect(normalizePhoneForDedupe("+91 98765 43210")).toBe("9876543210");
    expect(normalizePhoneForDedupe("919876543210")).toBe("9876543210");
    expect(normalizePhoneForDedupe("09876543210")).toBe("9876543210");
    expect(normalizePhoneForDedupe("98765-43210")).toBe("9876543210");
    expect(normalizePhoneForDedupe("+44 20 7946 0958")).toBe("442079460958");

    expect(normalizeEmail("  Guest.Name@Example.COM ")).toBe("guest.name@example.com");
    expect(normalizeEmail(null)).toBe("");

    expect(slugify("Garden & Lawn Dining!")).toBe("garden-and-lawn-dining");
  });
});

describe("Sliding-window rate limiter & IP extraction", () => {
  beforeEach(() => {
    clearRateLimiter();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T10:00:00.000Z"));
  });

  afterEach(() => {
    clearRateLimiter();
    vi.useRealTimers();
  });

  it("extracts client IP from x-forwarded-for, x-real-ip, or local fallback", () => {
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" }))
    ).toBe("203.0.113.10");
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4"
    );
    expect(getClientIp(new Headers())).toBe("local");
  });

  it("enforces max requests per window, isolates namespaces/keys, and resets after window expires", () => {
    const r1 = checkRateLimit("contact", "1.2.3.4", 2, 10_000);
    const r2 = checkRateLimit("contact", "1.2.3.4", 2, 10_000);
    const r3 = checkRateLimit("contact", "1.2.3.4", 2, 10_000);

    expect(r1).toMatchObject({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(r2).toMatchObject({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Different namespace or IP remains allowed
    expect(checkRateLimit("room-enquiry", "1.2.3.4", 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit("contact", "5.6.7.8", 2, 10_000).allowed).toBe(true);

    // Advance past window
    vi.advanceTimersByTime(10_001);
    expect(checkRateLimit("contact", "1.2.3.4", 2, 10_000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });

    // clearRateLimiter clears everything immediately
    checkRateLimit("contact", "1.2.3.4", 2, 10_000);
    clearRateLimiter();
    expect(checkRateLimit("contact", "1.2.3.4", 2, 10_000).remaining).toBe(1);
  });
});
