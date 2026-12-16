import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/api-response";

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockCookieGet = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    adminUser: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (...args: unknown[]) => mockCookieGet(...args),
  }),
}));

import {
  authenticateAdminCredentials,
  getSessionCookieOptions,
  hashPassword,
  requireAuth,
  requireServerSession,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import { getAuthSecret } from "@/lib/env";

describe("Password hashing, JWT session tokens, and AUTH_SECRET rules", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("hashes and verifies passwords via bcryptjs", async () => {
    const hash = await hashPassword("RelaxAdmin!2026");
    expect(hash).not.toBe("RelaxAdmin!2026");
    expect(await verifyPassword("RelaxAdmin!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies HS256 JWT tokens and rejects tampered or invalid tokens", async () => {
    const token = await signSessionToken({
      sub: "admin_1",
      email: "admin@relaxtehatta.local",
      name: "Relax Admin",
      role: "ADMIN",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      sub: "admin_1",
      email: "admin@relaxtehatta.local",
      name: "Relax Admin",
      role: "ADMIN",
    });

    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken("not.a.jwt")).toBeNull();
  });

  it("enforces >= 32-char AUTH_SECRET in production runtime but allows build phase & dev fallback", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("AUTH_SECRET", "short-secret");
    expect(() => getAuthSecret()).toThrow(/AUTH_SECRET/);

    vi.stubEnv("AUTH_SECRET", "a".repeat(32));
    expect(getAuthSecret()).toBe("a".repeat(32));

    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(getAuthSecret().length).toBeGreaterThanOrEqual(32);
  });

  it("returns secure httpOnly cookie options", () => {
    const opts = getSessionCookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.sameSite).toBe("lax");
    expect(opts.path).toBe("/");
    expect(opts.maxAge).toBe(SESSION_TTL_SECONDS);
  });
});

describe("RBAC guards and credential authentication", () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
    mockUpdate.mockReset();
    mockCookieGet.mockReset();
  });

  it("rejects unauthenticated requests with 401 UNAUTHORIZED", async () => {
    const req = new Request("http://127.0.0.1:3000/api/admin");
    await expect(requireAuth(req)).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
  });

  it("rejects deactivated admin/staff tokens immediately with 401 UNAUTHORIZED", async () => {
    const token = await signSessionToken({
      sub: "staff_inactive",
      email: "staff@relaxtehatta.local",
      name: "Former Staff",
      role: "STAFF",
    });

    mockFindUnique.mockResolvedValueOnce({
      id: "staff_inactive",
      name: "Former Staff",
      email: "staff@relaxtehatta.local",
      role: "STAFF",
      isActive: false,
    });

    const req = new Request("http://127.0.0.1:3000/api/admin", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` },
    });

    await expect(requireAuth(req)).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
  });

  it("enforces role permissions (STAFF forbidden on ADMIN-only routes)", async () => {
    const staffToken = await signSessionToken({
      sub: "staff_1",
      email: "staff@relaxtehatta.local",
      name: "Staff",
      role: "STAFF",
    });

    mockFindUnique.mockResolvedValue({
      id: "staff_1",
      name: "Staff",
      email: "staff@relaxtehatta.local",
      role: "STAFF",
      isActive: true,
    });

    const req = new Request("http://127.0.0.1:3000/api/admin/users", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${staffToken}` },
    });

    await expect(requireAuth(req, ["ADMIN", "STAFF"])).resolves.toMatchObject({
      id: "staff_1",
      role: "STAFF",
    });

    await expect(requireAuth(req, ["ADMIN"])).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("supports requireServerSession using Next.js cookies()", async () => {
    const adminToken = await signSessionToken({
      sub: "admin_1",
      email: "admin@relaxtehatta.local",
      name: "Admin",
      role: "ADMIN",
    });

    mockCookieGet.mockReturnValue({ value: adminToken });
    mockFindUnique.mockResolvedValue({
      id: "admin_1",
      name: "Admin",
      email: "admin@relaxtehatta.local",
      role: "ADMIN",
      isActive: true,
    });

    const session = await requireServerSession(["ADMIN"]);
    expect(session).toMatchObject({ id: "admin_1", role: "ADMIN" });
  });

  it("rejects disabled accounts with 403 ACCOUNT_DISABLED and updates lastLoginAt on success", async () => {
    const passwordHash = await hashPassword("ValidPass!2026");

    mockFindUnique.mockResolvedValueOnce(null);
    await expect(
      authenticateAdminCredentials("missing@relaxtehatta.local", "ValidPass!2026")
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    mockFindUnique.mockResolvedValueOnce({
      id: "u_1",
      name: "Staff",
      email: "staff@relaxtehatta.local",
      role: "STAFF",
      isActive: true,
      passwordHash,
    });
    await expect(
      authenticateAdminCredentials("staff@relaxtehatta.local", "WrongPass")
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    mockFindUnique.mockResolvedValueOnce({
      id: "u_2",
      name: "Disabled Staff",
      email: "disabled@relaxtehatta.local",
      role: "STAFF",
      isActive: false,
      passwordHash,
    });
    await expect(
      authenticateAdminCredentials("disabled@relaxtehatta.local", "ValidPass!2026")
    ).rejects.toMatchObject({ status: 403, code: "ACCOUNT_DISABLED" });

    mockFindUnique.mockResolvedValueOnce({
      id: "u_1",
      name: "Active Admin",
      email: "admin@relaxtehatta.local",
      role: "ADMIN",
      isActive: true,
      passwordHash,
    });
    mockUpdate.mockResolvedValueOnce({ id: "u_1" });

    const res = await authenticateAdminCredentials(
      "  ADMIN@RELAXTEHATTA.LOCAL ",
      "ValidPass!2026"
    );
    expect(res.admin).toMatchObject({
      id: "u_1",
      role: "ADMIN",
      isActive: true,
    });
    expect(typeof res.token).toBe("string");
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(AppError).toBeDefined();
  });
});
