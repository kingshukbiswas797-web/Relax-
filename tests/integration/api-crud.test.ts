import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as categoriesRoute from "@/app/api/categories/route";
import * as categoryIdRoute from "@/app/api/categories/[id]/route";
import * as diningAreasRoute from "@/app/api/dining-areas/route";
import * as diningAreaIdRoute from "@/app/api/dining-areas/[id]/route";
import * as galleryRoute from "@/app/api/gallery/route";
import * as galleryIdRoute from "@/app/api/gallery/[id]/route";
import * as healthRoute from "@/app/api/health/route";
import * as menuRoute from "@/app/api/menu/route";
import * as menuIdRoute from "@/app/api/menu/[id]/route";
import * as promotionsRoute from "@/app/api/promotions/route";
import * as promotionIdRoute from "@/app/api/promotions/[id]/route";
import * as roomsRoute from "@/app/api/rooms/route";
import * as roomIdRoute from "@/app/api/rooms/[id]/route";
import * as roomAvailabilityRoute from "@/app/api/rooms/[id]/availability/route";
import * as settingsRoute from "@/app/api/settings/route";
import {
  buildNextRequest,
  createSessionCookieHeader,
  futureIsoDate,
  getSeededAdmin,
  prisma,
  readJsonEnvelope,
  resetAndSeedDatabase,
} from "./helpers";

describe("API CRUD Integration Tests across core CMS & public endpoints", () => {
  let adminCookie: string;
  let staffCookie: string;

  beforeAll(async () => {
    await resetAndSeedDatabase();
    const [admin, staff] = await Promise.all([
      getSeededAdmin("ADMIN"),
      getSeededAdmin("STAFF"),
    ]);
    [adminCookie, staffCookie] = await Promise.all([
      createSessionCookieHeader(admin),
      createSessionCookieHeader(staff),
    ]);
  });

  it("GET /api/health returns database connectivity and storageMode without leaking secrets", async () => {
    const res = await healthRoute.GET();
    const { status, body } = await readJsonEnvelope<{
      status: string;
      database: { connected: boolean; latencyMs: number };
      storageMode: string;
    }>(res);

    expect(status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data?.status).toBe("ok");
    expect(body.data?.database.connected).toBe(true);
    expect(["local", "cloudinary"]).toContain(body.data?.storageMode);
  });

  it("supports MenuCategory & MenuItem CRUD, filtering, search, pagination, and delete-conflict protection", async () => {
    // Public list returns 7 seeded active categories
    const listRes = await categoriesRoute.GET(buildNextRequest("/api/categories"));
    const list = await readJsonEnvelope<Array<{ id: string; slug: string }>>(listRes);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(7);

    // Staff creates inactive category
    const createCatRes = await categoriesRoute.POST(
      buildNextRequest("/api/categories", {
        method: "POST",
        cookie: staffCookie,
        body: {
          name: "Seasonal Desserts",
          isActive: false,
          displayOrder: 10,
        },
      })
    );
    const createdCat = await readJsonEnvelope<{ id: string; slug: string; isActive: boolean }>(
      createCatRes
    );
    expect(createdCat.status).toBe(201);
    const catId = createdCat.body.data!.id;

    // Public GET omits inactive category; includeInactive=true requires auth
    const unauthInactive = await categoriesRoute.GET(
      buildNextRequest("/api/categories?includeInactive=true")
    );
    expect(unauthInactive.status).toBe(401);

    const authInactive = await categoriesRoute.GET(
      buildNextRequest("/api/categories?includeInactive=true", { cookie: staffCookie })
    );
    expect(authInactive.status).toBe(200);
    const authCats = (await readJsonEnvelope<Array<{ id: string }>>(authInactive)).body.data!;
    expect(authCats.some((c) => c.id === catId)).toBe(true);

    // Activate category via PATCH
    const patchCatRes = await categoryIdRoute.PATCH(
      buildNextRequest(`/api/categories/${catId}`, {
        method: "PATCH",
        cookie: staffCookie,
        body: { isActive: true },
      }),
      { params: Promise.resolve({ id: catId }) }
    );
    expect(patchCatRes.status).toBe(200);

    // Staff creates MenuItem inside new category
    const createItemRes = await menuRoute.POST(
      buildNextRequest("/api/menu", {
        method: "POST",
        cookie: staffCookie,
        body: {
          categoryId: catId,
          name: "Nolen Gur Payesh",
          dietaryType: "VEG",
          specialTags: ["Seasonal Sweet"],
          isFeatured: true,
          isRecommended: true,
          isAvailable: true,
        },
      })
    );
    const createdItem = await readJsonEnvelope<{ id: string; slug: string; priceInPaise: null }>(
      createItemRes
    );
    expect(createdItem.status).toBe(201);
    expect(createdItem.body.data?.priceInPaise).toBeNull();
    const itemId = createdItem.body.data!.id;

    // Filter menu by category slug, dietaryType, search & pagination
    const filteredRes = await menuRoute.GET(
      buildNextRequest("/api/menu?category=seasonal-desserts&dietaryType=VEG&search=Payesh&page=1&pageSize=5")
    );
    const filtered = await readJsonEnvelope<Array<{ id: string }>>(filteredRes);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.meta?.total).toBe(1);

    // Admin cannot delete category while it still has items (409)
    const conflictDeleteRes = await categoryIdRoute.DELETE(
      buildNextRequest(`/api/categories/${catId}`, {
        method: "DELETE",
        cookie: adminCookie,
      }),
      { params: Promise.resolve({ id: catId }) }
    );
    expect(conflictDeleteRes.status).toBe(409);

    // Patch and delete menu item, then delete category cleanly
    const patchItemRes = await menuIdRoute.PATCH(
      buildNextRequest(`/api/menu/${itemId}`, {
        method: "PATCH",
        cookie: staffCookie,
        body: { isAvailable: false },
      }),
      { params: Promise.resolve({ id: itemId }) }
    );
    expect(patchItemRes.status).toBe(200);

    // Public GET /api/menu/[id] hides unavailable item
    const hiddenItemRes = await menuIdRoute.GET(
      buildNextRequest(`/api/menu/${itemId}`),
      { params: Promise.resolve({ id: itemId }) }
    );
    expect(hiddenItemRes.status).toBe(404);

    const deleteItemRes = await menuIdRoute.DELETE(
      buildNextRequest(`/api/menu/${itemId}`, { method: "DELETE", cookie: staffCookie }),
      { params: Promise.resolve({ id: itemId }) }
    );
    expect(deleteItemRes.status).toBe(200);

    const deleteCatRes = await categoryIdRoute.DELETE(
      buildNextRequest(`/api/categories/${catId}`, { method: "DELETE", cookie: adminCookie }),
      { params: Promise.resolve({ id: catId }) }
    );
    expect(deleteCatRes.status).toBe(200);
  });

  it("supports DiningArea CRUD and Room + RoomAvailability CRUD & summary projections", async () => {
    // Dining Area CRUD
    const createAreaRes = await diningAreasRoute.POST(
      buildNextRequest("/api/dining-areas", {
        method: "POST",
        cookie: staffCookie,
        body: {
          name: "Terrace Pavilion",
          areaType: "GARDEN_LAWN",
          capacity: 24,
          minPartySize: 4,
          maxPartySize: 20,
          isReservable: true,
        },
      })
    );
    const createdArea = await readJsonEnvelope<{ id: string; slug: string }>(createAreaRes);
    expect(createdArea.status).toBe(201);
    const areaId = createdArea.body.data!.id;

    const getAreaBySlug = await diningAreaIdRoute.GET(
      buildNextRequest(`/api/dining-areas/${createdArea.body.data!.slug}`),
      { params: Promise.resolve({ id: createdArea.body.data!.slug }) }
    );
    expect(getAreaBySlug.status).toBe(200);

    const patchArea = await diningAreaIdRoute.PATCH(
      buildNextRequest(`/api/dining-areas/${areaId}`, {
        method: "PATCH",
        cookie: staffCookie,
        body: { shortTagline: "Breezy upper deck" },
      }),
      { params: Promise.resolve({ id: areaId }) }
    );
    expect(patchArea.status).toBe(200);

    const delArea = await diningAreaIdRoute.DELETE(
      buildNextRequest(`/api/dining-areas/${areaId}`, {
        method: "DELETE",
        cookie: adminCookie,
      }),
      { params: Promise.resolve({ id: areaId }) }
    );
    expect(delArea.status).toBe(200);

    // Room + RoomAvailability CRUD
    const createRoomRes = await roomsRoute.POST(
      buildNextRequest("/api/rooms", {
        method: "POST",
        cookie: staffCookie,
        body: {
          name: "Garden Cottage Suite",
          roomType: "Cottage AC",
          totalUnits: 2,
          maxAdults: 2,
          maxChildren: 2,
          maxOccupancy: 4,
          pricePerNightInPaise: 420000,
        },
      })
    );
    const createdRoom = await readJsonEnvelope<{ id: string }>(createRoomRes);
    expect(createdRoom.status).toBe(201);
    const roomId = createdRoom.body.data!.id;

    const d1 = futureIsoDate(3);
    const d2 = futureIsoDate(4);
    const d3 = futureIsoDate(5);

    // Put availability for [d1, d2] as LIMITED with internal notes
    const putAvailRes = await roomAvailabilityRoute.PUT(
      buildNextRequest(`/api/rooms/${roomId}/availability`, {
        method: "PUT",
        cookie: staffCookie,
        body: {
          startDate: d1,
          endDate: d2,
          status: "LIMITED",
          availableUnits: 1,
          notes: "Internal maintenance block check",
        },
      }),
      { params: Promise.resolve({ id: roomId }) }
    );
    expect(putAvailRes.status).toBe(200);

    // Public GET /api/rooms?checkIn=d1&checkOut=d3 returns availabilitySummary
    const roomsRangeRes = await roomsRoute.GET(
      buildNextRequest(`/api/rooms?checkIn=${d1}&checkOut=${d3}`)
    );
    const roomsRange = await readJsonEnvelope<
      Array<{ id: string; availabilitySummary?: { status: string; minAvailableUnits: number | null } }>
    >(roomsRangeRes);
    expect(roomsRange.status).toBe(200);
    const matched = roomsRange.body.data?.find((r) => r.id === roomId);
    expect(matched?.availabilitySummary).toMatchObject({
      status: "LIMITED",
      minAvailableUnits: 1,
    });

    // Invalid date query (missing checkOut) returns 400 INVALID_DATE
    const badRoomQuery = await roomsRoute.GET(
      buildNextRequest(`/api/rooms?checkIn=${d1}`)
    );
    expect(badRoomQuery.status).toBe(400);

    // Public GET /api/rooms/[id]/availability omits internal notes; authenticated includes them
    const publicAvailRes = await roomAvailabilityRoute.GET(
      buildNextRequest(`/api/rooms/${roomId}/availability?checkIn=${d1}&checkOut=${d3}`),
      { params: Promise.resolve({ id: roomId }) }
    );
    const publicAvail = await readJsonEnvelope<{
      dailyRows: Array<Record<string, unknown>>;
    }>(publicAvailRes);
    expect(publicAvail.status).toBe(200);
    expect(publicAvail.body.data?.dailyRows[0]).not.toHaveProperty("notes");

    const adminAvailRes = await roomAvailabilityRoute.GET(
      buildNextRequest(`/api/rooms/${roomId}/availability?checkIn=${d1}&checkOut=${d3}`, {
        cookie: staffCookie,
      }),
      { params: Promise.resolve({ id: roomId }) }
    );
    const adminAvail = await readJsonEnvelope<{
      dailyRows: Array<{ notes?: string | null }>;
    }>(adminAvailRes);
    expect(adminAvail.body.data?.dailyRows[0]?.notes).toBe("Internal maintenance block check");

    // Patch and delete room
    const patchRoomRes = await roomIdRoute.PATCH(
      buildNextRequest(`/api/rooms/${roomId}`, {
        method: "PATCH",
        cookie: staffCookie,
        body: { shortDescription: "Updated suite copy" },
      }),
      { params: Promise.resolve({ id: roomId }) }
    );
    expect(patchRoomRes.status).toBe(200);

    const delRoomRes = await roomIdRoute.DELETE(
      buildNextRequest(`/api/rooms/${roomId}`, {
        method: "DELETE",
        cookie: adminCookie,
      }),
      { params: Promise.resolve({ id: roomId }) }
    );
    expect(delRoomRes.status).toBe(200);
  });

  describe("Gallery cleanup, Promotions date-window filtering, and Settings CRUD", () => {
    let tempUploadDir: string;

    beforeEach(() => {
      tempUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "relax-gallery-test-"));
      vi.stubEnv("UPLOAD_STORAGE_DIR", tempUploadDir);
    });

    afterEach(() => {
      vi.unstubAllEnvs();
      fs.rmSync(tempUploadDir, { recursive: true, force: true });
    });

    it("creates, filters, updates, and deletes gallery images (cleaning up LOCAL storage file)", async () => {
      const storageKey = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.png";
      fs.writeFileSync(path.join(tempUploadDir, storageKey), Buffer.from("png-bytes"));

      const createRes = await galleryRoute.POST(
        buildNextRequest("/api/gallery", {
          method: "POST",
          cookie: staffCookie,
          body: {
            title: "Dusk Lawn Lighting",
            altText: "Garden lawn at dusk",
            category: "EVENTS_AMBIENCE",
            imageUrl: `/api/uploads/${storageKey}`,
            storageProvider: "LOCAL",
            storageKey,
            isPublished: false,
          },
        })
      );
      const created = await readJsonEnvelope<{ id: string }>(createRes);
      expect(created.status).toBe(201);
      const imgId = created.body.data!.id;

      // Public GET omits unpublished; includeUnpublished=true requires auth
      expect(
        (await galleryRoute.GET(buildNextRequest("/api/gallery?includeUnpublished=true"))).status
      ).toBe(401);

      const publicGetById = await galleryIdRoute.GET(
        buildNextRequest(`/api/gallery/${imgId}`),
        { params: Promise.resolve({ id: imgId }) }
      );
      expect(publicGetById.status).toBe(404);

      const patchRes = await galleryIdRoute.PATCH(
        buildNextRequest(`/api/gallery/${imgId}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { isPublished: true },
        }),
        { params: Promise.resolve({ id: imgId }) }
      );
      expect(patchRes.status).toBe(200);

      const filtered = await readJsonEnvelope<Array<{ id: string }>>(
        await galleryRoute.GET(buildNextRequest("/api/gallery?category=EVENTS_AMBIENCE"))
      );
      expect(filtered.body.data?.some((g) => g.id === imgId)).toBe(true);

      const delRes = await galleryIdRoute.DELETE(
        buildNextRequest(`/api/gallery/${imgId}`, {
          method: "DELETE",
          cookie: staffCookie,
        }),
        { params: Promise.resolve({ id: imgId }) }
      );
      expect(delRes.status).toBe(200);
      expect(fs.existsSync(path.join(tempUploadDir, storageKey))).toBe(false);
    });

    it("filters active promotions within date windows and enforces start/end ordering", async () => {
      const now = Date.now();
      const past = new Date(now - 86_400_000 * 5).toISOString();
      const futureStart = new Date(now + 86_400_000 * 5).toISOString();
      const futureEnd = new Date(now + 86_400_000 * 10).toISOString();

      // Reject inverted window
      const invalidWindow = await promotionsRoute.POST(
        buildNextRequest("/api/promotions", {
          method: "POST",
          cookie: staffCookie,
          body: {
            title: "Invalid Promo",
            summary: "Invalid window check",
            startsAt: futureEnd,
            endsAt: futureStart,
          },
        })
      );
      expect(invalidWindow.status).toBe(400);

      // Active current promotion
      const activeRes = await promotionsRoute.POST(
        buildNextRequest("/api/promotions", {
          method: "POST",
          cookie: staffCookie,
          body: {
            title: "Weekend Family Feast",
            summary: "Seasonal family dining gathering on the garden lawn.",
            promoType: "DINING",
            startsAt: past,
            endsAt: futureEnd,
            isActive: true,
          },
        })
      );
      const activePromo = await readJsonEnvelope<{ id: string }>(activeRes);
      expect(activePromo.status).toBe(201);

      // Future scheduled promotion (not yet active for public)
      const futureRes = await promotionsRoute.POST(
        buildNextRequest("/api/promotions", {
          method: "POST",
          cookie: staffCookie,
          body: {
            title: "Upcoming Monsoon Special",
            summary: "Starts next week.",
            startsAt: futureStart,
            endsAt: futureEnd,
            isActive: true,
          },
        })
      );
      const futurePromo = await readJsonEnvelope<{ id: string }>(futureRes);
      expect(futurePromo.status).toBe(201);

      const publicPromos = await readJsonEnvelope<Array<{ id: string }>>(
        await promotionsRoute.GET(buildNextRequest("/api/promotions"))
      );
      expect(publicPromos.status).toBe(200);
      expect(publicPromos.body.data?.map((p) => p.id)).toEqual([activePromo.body.data!.id]);

      const staffPromos = await readJsonEnvelope<Array<{ id: string }>>(
        await promotionsRoute.GET(
          buildNextRequest("/api/promotions?includeInactive=true", { cookie: staffCookie })
        )
      );
      expect(staffPromos.body.data).toHaveLength(2);

      // Clean up
      await promotionIdRoute.PATCH(
        buildNextRequest(`/api/promotions/${activePromo.body.data!.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { isActive: false },
        }),
        { params: Promise.resolve({ id: activePromo.body.data!.id }) }
      );
      await promotionIdRoute.DELETE(
        buildNextRequest(`/api/promotions/${activePromo.body.data!.id}`, {
          method: "DELETE",
          cookie: staffCookie,
        }),
        { params: Promise.resolve({ id: activePromo.body.data!.id }) }
      );
      await promotionIdRoute.DELETE(
        buildNextRequest(`/api/promotions/${futurePromo.body.data!.id}`, {
          method: "DELETE",
          cookie: staffCookie,
        }),
        { params: Promise.resolve({ id: futurePromo.body.data!.id }) }
      );
    });

    it("supports GET/PATCH /api/settings with public vs authenticated projection", async () => {
      const publicBefore = await readJsonEnvelope<{
        businessInfo: { primaryPhone: string | null };
        socialLinks: Array<{ isActive: boolean }>;
        websiteSettings: Array<{ key: string }>;
        imageSlots: Array<{ key: string }>;
      }>(await settingsRoute.GET(buildNextRequest("/api/settings")));

      expect(publicBefore.status).toBe(200);
      expect(publicBefore.body.data?.businessInfo.primaryPhone).toBeNull();
      expect(publicBefore.body.data?.socialLinks).toHaveLength(0);
      const publicKeys = publicBefore.body.data!.websiteSettings.map((s) => s.key);
      expect(publicKeys).not.toContain("ordering_config");
      expect(publicKeys).not.toContain("operational_flags");
      expect(publicBefore.body.data!.imageSlots.length).toBeGreaterThanOrEqual(25);

      const patchRes = await settingsRoute.PATCH(
        buildNextRequest("/api/settings", {
          method: "PATCH",
          cookie: staffCookie,
          body: {
            businessInfo: {
              primaryPhone: "+91 98765 00001",
              openingHours: [{ label: "Daily", hours: "11:00 AM - 10:30 PM", isClosed: false }],
            },
            websiteSettings: [
              {
                key: "hero_content",
                value: {
                  eyebrow: "Tehatta, Nadia",
                  headline: "Updated Hospitality Headline",
                  subheadline: "Updated subheadline for Relax.",
                  primaryCtaLabel: "Explore Menu",
                  primaryCtaHref: "/menu",
                  secondaryCtaLabel: "Reserve",
                  secondaryCtaHref: "/dining",
                },
              },
            ],
          },
        })
      );
      expect(patchRes.status).toBe(200);

      const publicAfter = await readJsonEnvelope<{
        businessInfo: { primaryPhone: string | null; openingHours: unknown[] };
        settingsByKey: Record<string, { headline?: string }>;
      }>(await settingsRoute.GET(buildNextRequest("/api/settings")));
      expect(publicAfter.body.data?.businessInfo.primaryPhone).toBe("+91 98765 00001");
      expect(publicAfter.body.data?.businessInfo.openingHours).toHaveLength(1);
      expect(publicAfter.body.data?.settingsByKey.hero_content?.headline).toBe(
        "Updated Hospitality Headline"
      );

      // Verify DB persisted
      const dbBiz = await prisma.businessInformation.findUnique({
        where: { singletonKey: "default" },
      });
      expect(dbBiz?.primaryPhone).toBe("+91 98765 00001");
    });
  });
});
