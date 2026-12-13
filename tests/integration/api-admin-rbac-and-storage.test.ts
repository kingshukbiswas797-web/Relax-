import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as adminSummaryGet } from "@/app/api/admin/route";
import { POST as loginPost } from "@/app/api/admin/auth/login/route";
import { POST as logoutPost } from "@/app/api/admin/auth/logout/route";
import { GET as meGet } from "@/app/api/admin/auth/me/route";
import { POST as uploadPost } from "@/app/api/admin/upload/route";
import { PATCH as adminUserPatch } from "@/app/api/admin/users/[id]/route";
import { GET as adminUsersGet, POST as adminUsersPost } from "@/app/api/admin/users/route";
import { DELETE as categoryDelete, PATCH as categoryPatch } from "@/app/api/categories/[id]/route";
import { POST as categoryPost } from "@/app/api/categories/route";
import {
  DELETE as diningAreaDelete,
  PATCH as diningAreaPatch,
} from "@/app/api/dining-areas/[id]/route";
import { POST as diningAreaPost } from "@/app/api/dining-areas/route";
import { DELETE as galleryDelete, PATCH as galleryPatch } from "@/app/api/gallery/[id]/route";
import { POST as galleryPost } from "@/app/api/gallery/route";
import { DELETE as menuDelete, PATCH as menuPatch } from "@/app/api/menu/[id]/route";
import { POST as menuPost } from "@/app/api/menu/route";
import {
  DELETE as promotionDelete,
  PATCH as promotionPatch,
} from "@/app/api/promotions/[id]/route";
import { POST as promotionPost } from "@/app/api/promotions/route";
import { DELETE as roomDelete, PATCH as roomPatch } from "@/app/api/rooms/[id]/route";
import { POST as roomPost } from "@/app/api/rooms/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import {
  DELETE as testimonialDelete,
  PATCH as testimonialPatch,
} from "@/app/api/testimonials/[id]/route";
import { GET as testimonialsGet, POST as testimonialsPost } from "@/app/api/testimonials/route";
import { GET as uploadReadGet } from "@/app/api/uploads/[key]/route";
import { prisma } from "@/lib/db";
import { resetRateLimiter } from "@/lib/rate-limit";
import {
  SEED_ADMIN_EMAIL,
  SEED_ADMIN_PASSWORD,
  SEED_STAFF_EMAIL,
  SEED_STAFF_PASSWORD,
  ensureSeededOnce,
  extractSessionCookie,
  loginAndGetCookie,
  makeNextRequest,
} from "./helpers";

function makePngBytes(): Uint8Array {
  const bytes = new Uint8Array(32);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  return bytes;
}

describe("Admin auth, RBAC (ADMIN vs STAFF), CRUD & local storage upload", () => {
  let adminCookie = "";
  let staffCookie = "";
  let tempUploadDir = "";

  const savedEnv: Record<string, string | undefined> = {};
  const createdAdminUserIds: string[] = [];
  const createdTestimonialIds: string[] = [];

  beforeAll(async () => {
    ensureSeededOnce();
    resetRateLimiter();

    for (const key of [
      "LOCAL_UPLOAD_DIR",
      "CLOUDINARY_CLOUD_NAME",
      "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET",
    ]) {
      savedEnv[key] = process.env[key];
    }

    tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), "relax-api-upload-"));
    process.env.LOCAL_UPLOAD_DIR = tempUploadDir;
    process.env.CLOUDINARY_CLOUD_NAME = "";
    process.env.CLOUDINARY_API_KEY = "";
    process.env.CLOUDINARY_API_SECRET = "";

    adminCookie = await loginAndGetCookie(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, "10.88.0.1");
    staffCookie = await loginAndGetCookie(SEED_STAFF_EMAIL, SEED_STAFF_PASSWORD, "10.88.0.2");
  });

  beforeEach(() => {
    resetRateLimiter();
  });

  afterAll(async () => {
    // Restore original homepage.sections if modified
    await prisma.testimonial.deleteMany({ where: { id: { in: createdTestimonialIds } } });
    await prisma.adminUser.deleteMany({ where: { id: { in: createdAdminUserIds } } });

    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    if (tempUploadDir) {
      await fs.rm(tempUploadDir, { recursive: true, force: true });
    }
    await prisma.$disconnect();
  });

  it("handles login, /me, logout, failed login, and 10-attempt login rate limit", async () => {
    const badLogin = await loginPost(
      makeNextRequest("/api/admin/auth/login", {
        method: "POST",
        headers: { "x-forwarded-for": "10.77.0.1" },
        body: { email: SEED_ADMIN_EMAIL, password: "wrong-password" },
      })
    );
    expect(badLogin.status).toBe(401);

    const meAdminRes = await meGet(makeNextRequest("/api/admin/auth/me", { cookie: adminCookie }));
    expect(meAdminRes.status).toBe(200);
    expect((await meAdminRes.json()).data.role).toBe("ADMIN");

    const meStaffRes = await meGet(makeNextRequest("/api/admin/auth/me", { cookie: staffCookie }));
    expect(meStaffRes.status).toBe(200);
    expect((await meStaffRes.json()).data.role).toBe("STAFF");

    const summaryRes = await adminSummaryGet(
      makeNextRequest("/api/admin", { cookie: staffCookie })
    );
    expect(summaryRes.status).toBe(200);
    const summaryBody = await summaryRes.json();
    expect(summaryBody.data.storageMode).toBe("local");
    expect(summaryBody.data.counts.totalDiningAreas).toBeGreaterThanOrEqual(5);

    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");

    // 10 attempts per 15 min per IP
    const bruteIp = "10.77.0.99";
    for (let i = 0; i < 10; i += 1) {
      const attempt = await loginPost(
        makeNextRequest("/api/admin/auth/login", {
          method: "POST",
          headers: { "x-forwarded-for": bruteIp },
          body: { email: SEED_ADMIN_EMAIL, password: "wrong-password" },
        })
      );
      expect(attempt.status).toBe(401);
    }

    const blocked = await loginPost(
      makeNextRequest("/api/admin/auth/login", {
        method: "POST",
        headers: { "x-forwarded-for": bruteIp },
        body: { email: SEED_ADMIN_EMAIL, password: SEED_ADMIN_PASSWORD },
      })
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });

  it("allows STAFF full CMS CRUD across catalog/content/moderation and STAFF_EDITABLE_SETTING_KEYS", async () => {
    const suffix = Date.now();

    // 1. Category + Menu Item CRUD (+ 409 when deleting non-empty category)
    const catRes = await categoryPost(
      makeNextRequest("/api/categories", {
        method: "POST",
        cookie: staffCookie,
        body: { name: `Desserts ${suffix}`, isFeatured: false },
      })
    );
    expect(catRes.status).toBe(201);
    const catId = (await catRes.json()).data.id;

    const itemRes = await menuPost(
      makeNextRequest("/api/menu", {
        method: "POST",
        cookie: staffCookie,
        body: {
          categoryId: catId,
          name: "Gulab Jamun",
          description: "Warm cardamom-scented milk dumplings.",
          price: null,
          dietaryType: "VEG",
        },
      })
    );
    expect(itemRes.status).toBe(201);
    const itemId = (await itemRes.json()).data.id;

    // Cannot delete category while item exists
    const catConflictDel = await categoryDelete(
      makeNextRequest(`/api/categories/${catId}`, { method: "DELETE", cookie: staffCookie }),
      { params: Promise.resolve({ id: catId }) }
    );
    expect(catConflictDel.status).toBe(409);

    // Patch & delete item, then patch & delete category
    expect(
      (
        await menuPatch(
          makeNextRequest(`/api/menu/${itemId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { isFeatured: true, price: 120 },
          }),
          { params: Promise.resolve({ id: itemId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await menuDelete(
          makeNextRequest(`/api/menu/${itemId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: itemId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await categoryPatch(
          makeNextRequest(`/api/categories/${catId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { isActive: false },
          }),
          { params: Promise.resolve({ id: catId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await categoryDelete(
          makeNextRequest(`/api/categories/${catId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: catId }) }
        )
      ).status
    ).toBe(200);

    // 2. Dining area CRUD
    const areaRes = await diningAreaPost(
      makeNextRequest("/api/dining-areas", {
        method: "POST",
        cookie: staffCookie,
        body: {
          name: `Test Gazebo ${suffix}`,
          areaType: "GARDEN_LAWN",
          description: "Temporary gazebo area for CRUD verification.",
        },
      })
    );
    expect(areaRes.status).toBe(201);
    const areaId = (await areaRes.json()).data.id;
    expect(
      (
        await diningAreaPatch(
          makeNextRequest(`/api/dining-areas/${areaId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { capacity: 16 },
          }),
          { params: Promise.resolve({ id: areaId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await diningAreaDelete(
          makeNextRequest(`/api/dining-areas/${areaId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: areaId }) }
        )
      ).status
    ).toBe(200);

    // 3. Room CRUD
    const roomRes = await roomPost(
      makeNextRequest("/api/rooms", {
        method: "POST",
        cookie: staffCookie,
        body: {
          name: `Staff Test Room ${suffix}`,
          description: "Temporary room created by staff user.",
          bedConfiguration: "Double Bed",
          pricePerNight: null,
        },
      })
    );
    expect(roomRes.status).toBe(201);
    const roomId = (await roomRes.json()).data.id;
    expect(
      (
        await roomPatch(
          makeNextRequest(`/api/rooms/${roomId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { isFeatured: true },
          }),
          { params: Promise.resolve({ id: roomId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await roomDelete(
          makeNextRequest(`/api/rooms/${roomId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: roomId }) }
        )
      ).status
    ).toBe(200);

    // 4. Gallery CRUD
    const galRes = await galleryPost(
      makeNextRequest("/api/gallery", {
        method: "POST",
        cookie: staffCookie,
        body: {
          title: "Staff Upload Entry",
          altText: "Staff uploaded image",
          category: "BIRYANI",
          imageUrl: "/placeholders/signature_biryani.svg",
        },
      })
    );
    expect(galRes.status).toBe(201);
    const galId = (await galRes.json()).data.id;
    expect(
      (
        await galleryPatch(
          makeNextRequest(`/api/gallery/${galId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { isFeatured: true },
          }),
          { params: Promise.resolve({ id: galId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await galleryDelete(
          makeNextRequest(`/api/gallery/${galId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: galId }) }
        )
      ).status
    ).toBe(200);

    // 5. Promotion CRUD
    const promoRes = await promotionPost(
      makeNextRequest("/api/promotions", {
        method: "POST",
        cookie: staffCookie,
        body: {
          title: `Weekend Family Gathering ${suffix}`,
          description: "Reserve Cottage Dining or Garden Lawn for weekend dinners.",
          promotionType: "DINING",
        },
      })
    );
    expect(promoRes.status).toBe(201);
    const promoId = (await promoRes.json()).data.id;
    expect(
      (
        await promotionPatch(
          makeNextRequest(`/api/promotions/${promoId}`, {
            method: "PATCH",
            cookie: staffCookie,
            body: { isFeatured: true },
          }),
          { params: Promise.resolve({ id: promoId }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await promotionDelete(
          makeNextRequest(`/api/promotions/${promoId}`, { method: "DELETE", cookie: staffCookie }),
          { params: Promise.resolve({ id: promoId }) }
        )
      ).status
    ).toBe(200);

    // 6. Testimonial moderation by STAFF (and ADMIN-only DELETE check)
    const submitRes = await testimonialsPost(
      makeNextRequest("/api/testimonials", {
        method: "POST",
        body: {
          guestName: "Moderation Guest",
          rating: 5,
          comment: "Lovely evening dining experience with family.",
        },
      })
    );
    const testimonialId = (await submitRes.json()).data.id;
    createdTestimonialIds.push(testimonialId);

    const staffModRes = await testimonialPatch(
      makeNextRequest(`/api/testimonials/${testimonialId}`, {
        method: "PATCH",
        cookie: staffCookie,
        body: { status: "APPROVED", moderatorNotes: "Verified visit" },
      }),
      { params: Promise.resolve({ id: testimonialId }) }
    );
    expect(staffModRes.status).toBe(200);

    const staffListRes = await testimonialsGet(
      makeNextRequest("/api/testimonials?scope=all", { cookie: staffCookie })
    );
    expect(staffListRes.status).toBe(200);
    const staffListBody = await staffListRes.json();
    expect(
      staffListBody.data.find((t: { id: string }) => t.id === testimonialId)?.moderatorNotes
    ).toBe("Verified visit");

    // STAFF cannot DELETE testimonial (403), ADMIN can (200)
    const staffDelRes = await testimonialDelete(
      makeNextRequest(`/api/testimonials/${testimonialId}`, {
        method: "DELETE",
        cookie: staffCookie,
      }),
      { params: Promise.resolve({ id: testimonialId }) }
    );
    expect(staffDelRes.status).toBe(403);

    const adminDelRes = await testimonialDelete(
      makeNextRequest(`/api/testimonials/${testimonialId}`, {
        method: "DELETE",
        cookie: adminCookie,
      }),
      { params: Promise.resolve({ id: testimonialId }) }
    );
    expect(adminDelRes.status).toBe(200);

    // 7. STAFF can update STAFF_EDITABLE_SETTING_KEYS
    const existingBar = await prisma.websiteSetting.findUniqueOrThrow({
      where: { key: "bar_social.content" },
    });
    const staffSettingsRes = await settingsPatch(
      makeNextRequest("/api/settings", {
        method: "PATCH",
        cookie: staffCookie,
        body: {
          websiteSettings: [
            {
              key: "bar_social.content",
              valueJson: existingBar.valueJson,
            },
          ],
        },
      })
    );
    expect(staffSettingsRes.status).toBe(200);
  });

  it("enforces 403 RBAC boundaries for STAFF and allows ADMIN operations", async () => {
    // STAFF forbidden from /api/admin/users
    expect(
      (await adminUsersGet(makeNextRequest("/api/admin/users", { cookie: staffCookie }))).status
    ).toBe(403);
    expect(
      (
        await adminUsersPost(
          makeNextRequest("/api/admin/users", {
            method: "POST",
            cookie: staffCookie,
            body: {
              name: "Unauthorized",
              email: "unauth@relax.local",
              password: "Password123",
              role: "STAFF",
            },
          })
        )
      ).status
    ).toBe(403);

    // STAFF forbidden from businessInfo, socialLinks, and non-staff setting keys
    expect(
      (
        await settingsPatch(
          makeNextRequest("/api/settings", {
            method: "PATCH",
            cookie: staffCookie,
            body: { businessInfo: { tagline: "Staff cannot edit" } },
          })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await settingsPatch(
          makeNextRequest("/api/settings", {
            method: "PATCH",
            cookie: staffCookie,
            body: {
              socialLinks: [
                { platform: "WEBSITE", label: "Site", url: "https://example.com" },
              ],
            },
          })
        )
      ).status
    ).toBe(403);

    expect(
      (
        await settingsPatch(
          makeNextRequest("/api/settings", {
            method: "PATCH",
            cookie: staffCookie,
            body: {
              websiteSettings: [{ key: "seo.defaults", valueJson: { siteName: "Blocked" } }],
            },
          })
        )
      ).status
    ).toBe(403);

    // ADMIN can update businessInfo & read users without leaking passwordHash/tokenVersion
    const existingBiz = await prisma.businessInformation.findUniqueOrThrow({
      where: { id: "primary" },
    });
    const adminSettingsRes = await settingsPatch(
      makeNextRequest("/api/settings", {
        method: "PATCH",
        cookie: adminCookie,
        body: { businessInfo: { tagline: existingBiz.tagline } },
      })
    );
    expect(adminSettingsRes.status).toBe(200);

    const usersRes = await adminUsersGet(
      makeNextRequest("/api/admin/users", { cookie: adminCookie })
    );
    expect(usersRes.status).toBe(200);
    const usersBody = await usersRes.json();
    for (const user of usersBody.data) {
      expect(user).not.toHaveProperty("passwordHash");
      expect(user).not.toHaveProperty("tokenVersion");
    }
  });

  it("revokes existing session cookies immediately when tokenVersion increments", async () => {
    const email = `temp-staff-${Date.now()}@relax.local`;
    const createRes = await adminUsersPost(
      makeNextRequest("/api/admin/users", {
        method: "POST",
        cookie: adminCookie,
        body: {
          name: "Temp Staff",
          email,
          password: "InitialPassword123",
          role: "STAFF",
        },
      })
    );
    expect(createRes.status).toBe(201);
    const tempUserId = (await createRes.json()).data.id;
    createdAdminUserIds.push(tempUserId);

    const loginRes = await loginPost(
      makeNextRequest("/api/admin/auth/login", {
        method: "POST",
        headers: { "x-forwarded-for": "10.55.0.1" },
        body: { email, password: "InitialPassword123" },
      })
    );
    expect(loginRes.status).toBe(200);
    const tempCookie = extractSessionCookie(loginRes.headers.get("set-cookie"))!;

    // Session works before password/active change
    expect((await meGet(makeNextRequest("/api/admin/auth/me", { cookie: tempCookie }))).status).toBe(
      200
    );

    // ADMIN changes password -> tokenVersion increments
    const patchRes = await adminUserPatch(
      makeNextRequest(`/api/admin/users/${tempUserId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { password: "RotatedPassword456" },
      }),
      { params: Promise.resolve({ id: tempUserId }) }
    );
    expect(patchRes.status).toBe(200);

    // Old cookie is immediately rejected (401)
    const revokedMe = await meGet(makeNextRequest("/api/admin/auth/me", { cookie: tempCookie }));
    expect(revokedMe.status).toBe(401);

    // Self-deactivation / self-demotion guard
    const adminMe = await (
      await meGet(makeNextRequest("/api/admin/auth/me", { cookie: adminCookie }))
    ).json();
    const selfDeactivate = await adminUserPatch(
      makeNextRequest(`/api/admin/users/${adminMe.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { isActive: false },
      }),
      { params: Promise.resolve({ id: adminMe.data.id }) }
    );
    expect(selfDeactivate.status).toBe(400);
  });

  it("uploads valid PNG to local disk, serves it with nosniff, and blocks fake SVG & path traversal", async () => {
    const pngBytes = makePngBytes();
    const formData = new FormData();
    formData.append(
      "file",
      new File([new Uint8Array(pngBytes)], "biryani.png", { type: "image/png" })
    );
    formData.append("slotKey", "signature_biryani");

    const uploadRes = await uploadPost(
      makeNextRequest("/api/admin/upload", {
        method: "POST",
        cookie: staffCookie,
        formData,
      })
    );
    expect(uploadRes.status).toBe(201);
    const uploadBody = await uploadRes.json();
    expect(uploadBody.data.provider).toBe("local");
    expect(uploadBody.data.mimeType).toBe("image/png");
    expect(uploadBody.data.url).toBe(`/api/uploads/${uploadBody.data.storageKey}`);

    // Retrieve uploaded file via /api/uploads/[key]
    const readRes = await uploadReadGet(
      makeNextRequest(uploadBody.data.url),
      { params: Promise.resolve({ key: uploadBody.data.storageKey }) }
    );
    expect(readRes.status).toBe(200);
    expect(readRes.headers.get("Content-Type")).toBe("image/png");
    expect(readRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const returnedBuf = Buffer.from(await readRes.arrayBuffer());
    expect(returnedBuf.equals(Buffer.from(pngBytes))).toBe(true);

    // Disguised SVG named .png -> 400
    const badForm = new FormData();
    badForm.append(
      "file",
      new File(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], "evil.png", {
        type: "image/png",
      })
    );
    const badUploadRes = await uploadPost(
      makeNextRequest("/api/admin/upload", {
        method: "POST",
        cookie: staffCookie,
        formData: badForm,
      })
    );
    expect(badUploadRes.status).toBe(400);
    expect((await badUploadRes.json()).error.code).toBe("INVALID_FILE_TYPE");

    // Path traversal / non-image extension on /api/uploads/[key] -> 400
    const traversalRes = await uploadReadGet(
      makeNextRequest("/api/uploads/..%2Fpackage.json"),
      { params: Promise.resolve({ key: "../package.json" }) }
    );
    expect(traversalRes.status).toBe(400);

    const svgKeyRes = await uploadReadGet(
      makeNextRequest("/api/uploads/550e8400-e29b-41d4-a716-446655440000.svg"),
      { params: Promise.resolve({ key: "550e8400-e29b-41d4-a716-446655440000.svg" }) }
    );
    expect(svgKeyRes.status).toBe(400);
  });
});
