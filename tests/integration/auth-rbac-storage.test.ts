import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as adminOverviewRoute from "@/app/api/admin/route";
import * as authLoginRoute from "@/app/api/admin/auth/login/route";
import * as authLogoutRoute from "@/app/api/admin/auth/logout/route";
import * as authMeRoute from "@/app/api/admin/auth/me/route";
import * as adminUploadRoute from "@/app/api/admin/upload/route";
import * as adminUsersRoute from "@/app/api/admin/users/route";
import * as adminUserIdRoute from "@/app/api/admin/users/[id]/route";
import * as categoriesRoute from "@/app/api/categories/route";
import * as categoryIdRoute from "@/app/api/categories/[id]/route";
import * as contactRoute from "@/app/api/contact/route";
import * as contactIdRoute from "@/app/api/contact/[id]/route";
import * as diningAreasRoute from "@/app/api/dining-areas/route";
import * as diningAreaIdRoute from "@/app/api/dining-areas/[id]/route";
import * as galleryRoute from "@/app/api/gallery/route";
import * as healthRoute from "@/app/api/health/route";
import * as menuRoute from "@/app/api/menu/route";
import * as promotionsRoute from "@/app/api/promotions/route";
import * as reservationsRoute from "@/app/api/reservations/route";
import * as reservationIdRoute from "@/app/api/reservations/[id]/route";
import * as roomEnquiriesRoute from "@/app/api/room-enquiries/route";
import * as roomEnquiryIdRoute from "@/app/api/room-enquiries/[id]/route";
import * as roomsRoute from "@/app/api/rooms/route";
import * as roomIdRoute from "@/app/api/rooms/[id]/route";
import * as settingsRoute from "@/app/api/settings/route";
import * as testimonialsRoute from "@/app/api/testimonials/route";
import * as testimonialStatsRoute from "@/app/api/testimonials/stats/route";
import * as testimonialIdRoute from "@/app/api/testimonials/[id]/route";
import * as uploadsKeyRoute from "@/app/api/uploads/[key]/route";
import {
  buildMultipartNextRequest,
  buildNextRequest,
  clearTestRateLimits,
  createSessionCookieHeader,
  extractSessionCookie,
  getSeededAdmin,
  prisma,
  readJsonEnvelope,
  resetAndSeedDatabase,
} from "./helpers";

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe("Auth, RBAC Matrix, Local Upload Security & Zero Secret Leakage", () => {
  let adminCookie: string;
  let staffCookie: string;
  let adminId: string;
  let staffId: string;

  beforeAll(async () => {
    await resetAndSeedDatabase();
    const [admin, staff] = await Promise.all([
      getSeededAdmin("ADMIN"),
      getSeededAdmin("STAFF"),
    ]);
    adminId = admin.id;
    staffId = staff.id;
    [adminCookie, staffCookie] = await Promise.all([
      createSessionCookieHeader(admin),
      createSessionCookieHeader(staff),
    ]);
  });

  beforeEach(() => {
    clearTestRateLimits();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    clearTestRateLimits();
  });

  it("handles login, logout, disabled-account 403, immediate token revocation, and login rate limiting", async () => {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "RelaxAdmin!2026";

    // Wrong password -> 401
    const badLogin = await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "10.5.0.1",
        body: { email: adminEmail, password: "WrongPassword!" },
      })
    );
    expect(badLogin.status).toBe(401);

    // Valid login -> 200 + httpOnly cookie + updates lastLoginAt
    const okLogin = await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "10.5.0.2",
        body: { email: adminEmail, password: adminPassword },
      })
    );
    expect(okLogin.status).toBe(200);
    const setCookieHeader = okLogin.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain("relax_session=");
    expect(setCookieHeader.toLowerCase()).toContain("httponly");

    const sessionCookie = extractSessionCookie(okLogin)!;
    const meRes = await authMeRoute.GET(
      buildNextRequest("/api/admin/auth/me", { cookie: sessionCookie })
    );
    expect(meRes.status).toBe(200);
    expect((await readJsonEnvelope<{ role: string }>(meRes)).body.data?.role).toBe("ADMIN");

    const updatedAdmin = await prisma.adminUser.findUniqueOrThrow({
      where: { id: adminId },
    });
    expect(updatedAdmin.lastLoginAt).not.toBeNull();

    // Logout clears cookie
    const logoutRes = await authLogoutRoute.POST();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");

    // Disabled staff: login returns 403 ACCOUNT_DISABLED AND existing token returns 401
    const staffEmail = process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local";
    const staffPassword = process.env.SEED_STAFF_PASSWORD || "RelaxStaff!2026";
    await prisma.adminUser.update({
      where: { id: staffId },
      data: { isActive: false },
    });

    const disabledLogin = await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "10.5.0.3",
        body: { email: staffEmail, password: staffPassword },
      })
    );
    expect(disabledLogin.status).toBe(403);
    expect((await readJsonEnvelope(disabledLogin)).body.error?.code).toBe("ACCOUNT_DISABLED");

    const revokedTokenRes = await authMeRoute.GET(
      buildNextRequest("/api/admin/auth/me", { cookie: staffCookie })
    );
    expect(revokedTokenRes.status).toBe(401);

    // Re-enable staff
    await prisma.adminUser.update({
      where: { id: staffId },
      data: { isActive: true },
    });

    // Login rate limiting
    vi.stubEnv("RATE_LIMIT_LOGIN_MAX", "2");
    clearTestRateLimits();
    await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "198.51.100.99",
        body: { email: adminEmail, password: "bad" },
      })
    );
    await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "198.51.100.99",
        body: { email: adminEmail, password: "bad" },
      })
    );
    const rateLimitedLogin = await authLoginRoute.POST(
      buildNextRequest("/api/admin/auth/login", {
        method: "POST",
        ip: "198.51.100.99",
        body: { email: adminEmail, password: adminPassword },
      })
    );
    expect(rateLimitedLogin.status).toBe(429);
    expect(rateLimitedLogin.headers.get("Retry-After")).toBeTruthy();
  });

  it("enforces 401 unauthenticated and 403 STAFF vs ADMIN RBAC across protected endpoints", async () => {
    // Unauthenticated privileged GETs -> 401
    const unauthGets = await Promise.all([
      adminOverviewRoute.GET(buildNextRequest("/api/admin")),
      authMeRoute.GET(buildNextRequest("/api/admin/auth/me")),
      adminUsersRoute.GET(buildNextRequest("/api/admin/users")),
      categoriesRoute.GET(buildNextRequest("/api/categories?includeInactive=true")),
      menuRoute.GET(buildNextRequest("/api/menu?includeUnavailable=true")),
      diningAreasRoute.GET(buildNextRequest("/api/dining-areas?includeInactive=true")),
      roomsRoute.GET(buildNextRequest("/api/rooms?includeInactive=true")),
      galleryRoute.GET(buildNextRequest("/api/gallery?includeUnpublished=true")),
      testimonialsRoute.GET(buildNextRequest("/api/testimonials?status=PENDING")),
      promotionsRoute.GET(buildNextRequest("/api/promotions?includeInactive=true")),
      settingsRoute.GET(buildNextRequest("/api/settings?includePrivate=true")),
      roomEnquiriesRoute.GET(buildNextRequest("/api/room-enquiries")),
      reservationsRoute.GET(buildNextRequest("/api/reservations")),
      contactRoute.GET(buildNextRequest("/api/contact")),
    ]);

    for (const res of unauthGets) {
      expect(res.status).toBe(401);
    }

    // STAFF can access operational dashboard overview
    const staffOverview = await adminOverviewRoute.GET(
      buildNextRequest("/api/admin", { cookie: staffCookie })
    );
    expect(staffOverview.status).toBe(200);

    // STAFF is forbidden (403) on ADMIN-only routes
    const staffForbidden = await Promise.all([
      adminUsersRoute.GET(buildNextRequest("/api/admin/users", { cookie: staffCookie })),
      adminUsersRoute.POST(
        buildNextRequest("/api/admin/users", {
          method: "POST",
          cookie: staffCookie,
          body: {
            name: "X",
            email: "x@relaxtehatta.local",
            password: "Password123!",
          },
        })
      ),
      categoryIdRoute.DELETE(
        buildNextRequest("/api/categories/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      diningAreaIdRoute.DELETE(
        buildNextRequest("/api/dining-areas/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      roomIdRoute.DELETE(
        buildNextRequest("/api/rooms/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      roomEnquiryIdRoute.DELETE(
        buildNextRequest("/api/room-enquiries/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      reservationIdRoute.DELETE(
        buildNextRequest("/api/reservations/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      testimonialIdRoute.DELETE(
        buildNextRequest("/api/testimonials/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
      contactIdRoute.DELETE(
        buildNextRequest("/api/contact/any", { method: "DELETE", cookie: staffCookie }),
        { params: Promise.resolve({ id: "any" }) }
      ),
    ]);

    for (const res of staffForbidden) {
      expect(res.status).toBe(403);
    }

    // PATCH /api/settings security: STAFF cannot edit adminOnly keys (403); unknown key -> 400; flag tampering -> 403
    const staffAdminSetting = await settingsRoute.PATCH(
      buildNextRequest("/api/settings", {
        method: "PATCH",
        cookie: staffCookie,
        body: {
          websiteSettings: [
            {
              key: "ordering_config",
              value: { onlineOrderingEnabled: true, onlinePaymentsEnabled: false, currency: "INR" },
            },
          ],
        },
      })
    );
    expect(staffAdminSetting.status).toBe(403);

    const adminFlagTamper = await settingsRoute.PATCH(
      buildNextRequest("/api/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          websiteSettings: [
            {
              key: "hero_content",
              isPublic: false,
              adminOnly: false,
              value: {},
            },
          ],
        },
      })
    );
    expect(adminFlagTamper.status).toBe(403);

    const unknownSettingKey = await settingsRoute.PATCH(
      buildNextRequest("/api/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          websiteSettings: [{ key: "arbitrary_key", value: {} }],
        },
      })
    );
    expect(unknownSettingKey.status).toBe(400);

    // ADMIN CAN update adminOnly keys like seo_global
    const adminSeoUpdate = await settingsRoute.PATCH(
      buildNextRequest("/api/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          websiteSettings: [
            {
              key: "seo_global",
              value: {
                siteTitle: "Relax Tehatta",
                titleTemplate: "%s | Relax",
                defaultDescription: "Relax restaurant and family AC stays in Tehatta.",
              },
            },
          ],
        },
      })
    );
    expect(adminSeoUpdate.status).toBe(200);
  });

  it("enforces AdminUser self-protection and last-active-admin guardrails", async () => {
    // Cannot self-deactivate, self-demote, or self-delete
    expect(
      (
        await adminUserIdRoute.PATCH(
          buildNextRequest(`/api/admin/users/${adminId}`, {
            method: "PATCH",
            cookie: adminCookie,
            body: { isActive: false },
          }),
          { params: Promise.resolve({ id: adminId }) }
        )
      ).status
    ).toBe(409);

    expect(
      (
        await adminUserIdRoute.PATCH(
          buildNextRequest(`/api/admin/users/${adminId}`, {
            method: "PATCH",
            cookie: adminCookie,
            body: { role: "STAFF" },
          }),
          { params: Promise.resolve({ id: adminId }) }
        )
      ).status
    ).toBe(409);

    expect(
      (
        await adminUserIdRoute.DELETE(
          buildNextRequest(`/api/admin/users/${adminId}`, {
            method: "DELETE",
            cookie: adminCookie,
          }),
          { params: Promise.resolve({ id: adminId }) }
        )
      ).status
    ).toBe(409);

    // Create second ADMIN, verify another admin cannot leave 0 active admins, then clean up
    const secondAdminRes = await adminUsersRoute.POST(
      buildNextRequest("/api/admin/users", {
        method: "POST",
        cookie: adminCookie,
        body: {
          name: "Second Admin",
          email: "admin2@relaxtehatta.local",
          password: "StrongPassword!2026",
          role: "ADMIN",
        },
      })
    );
    expect(secondAdminRes.status).toBe(201);
    const secondAdmin = (await readJsonEnvelope<{ id: string }>(secondAdminRes)).body.data!;
    const secondCookie = await createSessionCookieHeader({
      id: secondAdmin.id,
      email: "admin2@relaxtehatta.local",
      name: "Second Admin",
      role: "ADMIN",
    });

    // Deactivate first admin using second admin (succeeds because second admin remains active)
    expect(
      (
        await adminUserIdRoute.PATCH(
          buildNextRequest(`/api/admin/users/${adminId}`, {
            method: "PATCH",
            cookie: secondCookie,
            body: { isActive: false },
          }),
          { params: Promise.resolve({ id: adminId }) }
        )
      ).status
    ).toBe(200);

    // Now second admin is the last active ADMIN -> cannot demote self (409)
    expect(
      (
        await adminUserIdRoute.PATCH(
          buildNextRequest(`/api/admin/users/${secondAdmin.id}`, {
            method: "PATCH",
            cookie: secondCookie,
            body: { role: "STAFF" },
          }),
          { params: Promise.resolve({ id: secondAdmin.id }) }
        )
      ).status
    ).toBe(409);

    // Restore first admin and delete second admin
    await prisma.adminUser.update({
      where: { id: adminId },
      data: { isActive: true },
    });
    expect(
      (
        await adminUserIdRoute.DELETE(
          buildNextRequest(`/api/admin/users/${secondAdmin.id}`, {
            method: "DELETE",
            cookie: adminCookie,
          }),
          { params: Promise.resolve({ id: secondAdmin.id }) }
        )
      ).status
    ).toBe(200);
  });

  describe("Upload & Static Serving Security (/api/admin/upload & /api/uploads/[key])", () => {
    let tempUploadDir: string;

    beforeEach(() => {
      tempUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "relax-api-upload-"));
      vi.stubEnv("UPLOAD_STORAGE_DIR", tempUploadDir);
      vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
      vi.stubEnv("CLOUDINARY_API_KEY", "");
      vi.stubEnv("CLOUDINARY_API_SECRET", "");
    });

    afterEach(() => {
      vi.unstubAllEnvs();
      fs.rmSync(tempUploadDir, { recursive: true, force: true });
    });

    it("rejects unauthenticated, SVG/spoofed, and oversized uploads, and serves valid uploads without path traversal", async () => {
      // Unauthenticated upload -> 401
      const unauthForm = new FormData();
      unauthForm.append("file", new File([VALID_PNG_BYTES], "test.png", { type: "image/png" }));
      const unauthRes = await adminUploadRoute.POST(
        buildMultipartNextRequest("/api/admin/upload", unauthForm)
      );
      expect(unauthRes.status).toBe(401);

      // SVG upload -> 415
      const svgForm = new FormData();
      svgForm.append(
        "file",
        new File(["<svg xmlns='http://www.w3.org/2000/svg'></svg>"], "xss.svg", {
          type: "image/svg+xml",
        })
      );
      const svgRes = await adminUploadRoute.POST(
        buildMultipartNextRequest("/api/admin/upload", svgForm, { cookie: staffCookie })
      );
      expect(svgRes.status).toBe(415);

      // Oversized upload -> 413
      vi.stubEnv("MAX_UPLOAD_BYTES", "8");
      const bigForm = new FormData();
      bigForm.append("file", new File([VALID_PNG_BYTES], "big.png", { type: "image/png" }));
      const bigRes = await adminUploadRoute.POST(
        buildMultipartNextRequest("/api/admin/upload", bigForm, { cookie: staffCookie })
      );
      expect(bigRes.status).toBe(413);
      vi.stubEnv("MAX_UPLOAD_BYTES", "5242880");

      // Valid PNG upload -> 201
      const okForm = new FormData();
      okForm.append("file", new File([VALID_PNG_BYTES], "room.png", { type: "image/png" }));
      const okUpload = await adminUploadRoute.POST(
        buildMultipartNextRequest("/api/admin/upload", okForm, { cookie: staffCookie })
      );
      const uploaded = await readJsonEnvelope<{
        url: string;
        storageProvider: string;
        storageKey: string;
      }>(okUpload);
      expect(okUpload.status).toBe(201);
      expect(uploaded.body.data?.storageProvider).toBe("LOCAL");

      // Serve valid uploaded asset
      const serveRes = await uploadsKeyRoute.GET(
        buildNextRequest(uploaded.body.data!.url),
        { params: Promise.resolve({ key: uploaded.body.data!.storageKey }) }
      );
      expect(serveRes.status).toBe(200);
      expect(serveRes.headers.get("Content-Type")).toBe("image/png");
      expect(serveRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
      const servedBuf = Buffer.from(await serveRes.arrayBuffer());
      expect(servedBuf).toEqual(VALID_PNG_BYTES);

      // Path traversal & missing asset checks
      const traversalRes = await uploadsKeyRoute.GET(
        buildNextRequest("/api/uploads/..%2Fpackage.json"),
        { params: Promise.resolve({ key: "../package.json" }) }
      );
      expect(traversalRes.status).toBe(400);

      const missingRes = await uploadsKeyRoute.GET(
        buildNextRequest("/api/uploads/11111111-1111-4111-8111-111111111111.png"),
        { params: Promise.resolve({ key: "11111111-1111-4111-8111-111111111111.png" }) }
      );
      expect(missingRes.status).toBe(404);
    });
  });

  it("audits all public API responses and /api/admin/users for zero secret or private-field leakage", async () => {
    const publicResponses = await Promise.all([
      healthRoute.GET(),
      categoriesRoute.GET(buildNextRequest("/api/categories")),
      menuRoute.GET(buildNextRequest("/api/menu")),
      diningAreasRoute.GET(buildNextRequest("/api/dining-areas")),
      roomsRoute.GET(buildNextRequest("/api/rooms")),
      galleryRoute.GET(buildNextRequest("/api/gallery")),
      testimonialsRoute.GET(buildNextRequest("/api/testimonials")),
      testimonialStatsRoute.GET(),
      promotionsRoute.GET(buildNextRequest("/api/promotions")),
      settingsRoute.GET(buildNextRequest("/api/settings")),
    ]);

    for (const res of publicResponses) {
      expect(res.status).toBe(200);
      const raw = await res.text();
      for (const secretField of [
        "passwordHash",
        "AUTH_SECRET",
        "CLOUDINARY_API_SECRET",
        "postgresql://",
        "internalNotes",
        "moderationNotes",
        "ipAddress",
        "dedupeHash",
        "ordering_config",
        "operational_flags",
        "RelaxAdmin!2026",
        "RelaxStaff!2026",
      ]) {
        expect(raw).not.toContain(secretField);
      }
    }

    const usersRes = await adminUsersRoute.GET(
      buildNextRequest("/api/admin/users", { cookie: adminCookie })
    );
    const usersRaw = await usersRes.text();
    expect(usersRaw).not.toContain("passwordHash");
  });
});
