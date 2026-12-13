import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  hashPassword,
  parseCookieFromHeader,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

describe("auth — password hashing & verification", () => {
  it("hashes passwords with scrypt and unique random salts", () => {
    const h1 = hashPassword("Relax@Tehatta2026");
    const h2 = hashPassword("Relax@Tehatta2026");

    expect(h1).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(h2).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(h1).not.toBe(h2);
  });

  it("verifies matching passwords and rejects mismatches", () => {
    const stored = hashPassword("SuperSecret!99");

    expect(verifyPassword("SuperSecret!99", stored)).toBe(true);
    expect(verifyPassword("supersecret!99", stored)).toBe(false);
    expect(verifyPassword("WrongPassword", stored)).toBe(false);
    expect(verifyPassword("", stored)).toBe(false);
  });

  it("rejects malformed stored password hashes safely", () => {
    expect(verifyPassword("pass", "")).toBe(false);
    expect(verifyPassword("pass", "bcrypt$abc$def")).toBe(false);
    expect(verifyPassword("pass", "scrypt$onlytwoparts")).toBe(false);
    expect(verifyPassword("pass", "scrypt$$abcd")).toBe(false);
    expect(verifyPassword("pass", "scrypt$abcd$")).toBe(false);
    expect(verifyPassword("pass", "scrypt$00112233445566778899aabbccddeeff$deadbeef")).toBe(
      false
    );
  });
});

describe("auth — HMAC session tokens", () => {
  const originalSecret = process.env.AUTH_SECRET;

  afterEach(() => {
    vi.useRealTimers();
    if (originalSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalSecret;
    }
  });

  it("signs and verifies valid ADMIN and STAFF session tokens", () => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-16-chars";

    const adminToken = signSessionToken({ sub: "admin-1", role: "ADMIN", tv: 1 });
    const adminPayload = verifySessionToken(adminToken);

    expect(adminPayload).not.toBeNull();
    expect(adminPayload?.sub).toBe("admin-1");
    expect(adminPayload?.role).toBe("ADMIN");
    expect(adminPayload?.tv).toBe(1);
    expect(adminPayload!.exp - adminPayload!.iat).toBe(SESSION_TTL_SECONDS);

    const staffToken = signSessionToken({ sub: "staff-2", role: "STAFF", tv: 3 });
    const staffPayload = verifySessionToken(staffToken);
    expect(staffPayload?.sub).toBe("staff-2");
    expect(staffPayload?.role).toBe("STAFF");
    expect(staffPayload?.tv).toBe(3);
  });

  it("rejects tampered payloads and tampered signatures", () => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-16-chars";
    const token = signSessionToken({ sub: "admin-1", role: "ADMIN", tv: 1 });
    const [encoded, sig] = token.split(".");

    // Tamper payload (escalate tv or change sub)
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    decoded.sub = "admin-2";
    const tamperedPayload = Buffer.from(JSON.stringify(decoded), "utf8").toString("base64url");
    expect(verifySessionToken(`${tamperedPayload}.${sig}`)).toBeNull();

    // Tamper signature
    const flippedChar = sig[0] === "A" ? "B" : "A";
    const tamperedSig = `${flippedChar}${sig.slice(1)}`;
    expect(verifySessionToken(`${encoded}.${tamperedSig}`)).toBeNull();

    // Truncated signature
    expect(verifySessionToken(`${encoded}.${sig.slice(0, 10)}`)).toBeNull();
  });

  it("rejects malformed token strings", () => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-16-chars";
    expect(verifySessionToken("")).toBeNull();
    expect(verifySessionToken("no-dot-here")).toBeNull();
    expect(verifySessionToken(".signature")).toBeNull();
    expect(verifySessionToken("payload.")).toBeNull();
    expect(verifySessionToken("a.b.c")).toBeNull();
  });

  it("rejects expired tokens", () => {
    process.env.AUTH_SECRET = "test-secret-key-at-least-16-chars";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-01T10:00:00.000Z"));

    const token = signSessionToken({ sub: "admin-1", role: "ADMIN", tv: 1 });
    expect(verifySessionToken(token)).not.toBeNull();

    // Advance exactly to exp (verifySessionToken requires exp > now)
    vi.advanceTimersByTime(SESSION_TTL_SECONDS * 1000);
    expect(verifySessionToken(token)).toBeNull();

    // Advance well past exp
    vi.advanceTimersByTime(60_000);
    expect(verifySessionToken(token)).toBeNull();
  });

  it("rejects tokens signed with a different secret", () => {
    process.env.AUTH_SECRET = "first-secret-key-at-least-16-chars";
    const token = signSessionToken({ sub: "admin-1", role: "ADMIN", tv: 1 });

    process.env.AUTH_SECRET = "second-secret-key-at-least-16-chars";
    expect(verifySessionToken(token)).toBeNull();
  });
});

describe("auth — cookie header parsing", () => {
  it("extracts named cookie value from Cookie header", () => {
    const header = `theme=cream; ${SESSION_COOKIE_NAME}=abc.def%3D; other=1`;
    expect(parseCookieFromHeader(header, SESSION_COOKIE_NAME)).toBe("abc.def=");
    expect(parseCookieFromHeader(header, "theme")).toBe("cream");
    expect(parseCookieFromHeader(header, "missing")).toBeNull();
    expect(parseCookieFromHeader(null, SESSION_COOKIE_NAME)).toBeNull();
  });
});
