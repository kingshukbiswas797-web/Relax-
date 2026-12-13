import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as adminSummaryGet } from "@/app/api/admin/route";
import { GET as adminMeGet } from "@/app/api/admin/auth/me/route";
import { GET as adminUsersGet } from "@/app/api/admin/users/route";
import { GET as categoriesGet } from "@/app/api/categories/route";
import { GET as contactGet, POST as contactPost } from "@/app/api/contact/route";
import { GET as diningAreasGet } from "@/app/api/dining-areas/route";
import { GET as galleryGet } from "@/app/api/gallery/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as menuGet } from "@/app/api/menu/route";
import { GET as promotionsGet } from "@/app/api/promotions/route";
import { GET as reservationsGet, POST as reservationsPost } from "@/app/api/reservations/route";
import { GET as roomEnquiriesGet, POST as roomEnquiriesPost } from "@/app/api/room-enquiries/route";
import { GET as roomByIdGet } from "@/app/api/rooms/[id]/route";
import { GET as roomsGet } from "@/app/api/rooms/route";
import { GET as settingsGet } from "@/app/api/settings/route";
import { GET as testimonialsGet, POST as testimonialsPost } from "@/app/api/testimonials/route";
import { prisma } from "@/lib/db";
import { resetRateLimiter } from "@/lib/rate-limit";
import {
  SEED_ADMIN_EMAIL,
  SEED_ADMIN_PASSWORD,
  ensureSeededOnce,
  futureIstDate,
  loginAndGetCookie,
  makeNextRequest,
} from "./helpers";

describe("Public API routes, data-leak prevention, Zod & rate limiting", () => {
  const createdIds = {
    categoryIds: [] as string[],
    menuItemIds: [] as string[],
    diningAreaIds: [] as string[],
    roomIds: [] as string[],
    galleryIds: [] as string[],
    promotionIds: [] as string[],
    testimonialIds: [] as string[],
    settingKeys: [] as string[],
    socialLinkIds: [] as string[],
    contactIds: [] as string[],
    reservationIds: [] as string[],
    roomEnquiryIds: [] as string[],
  };

  let adminCookie = "";

  beforeAll(async () => {
    ensureSeededOnce();
    resetRateLimiter();
    adminCookie = await loginAndGetCookie(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD);
  });

  beforeEach(() => {
    resetRateLimiter();
  });

  afterAll(async () => {
    if (createdIds.roomEnquiryIds.length) {
      await prisma.bookingEnquiry.deleteMany({
        where: { id: { in: createdIds.roomEnquiryIds } },
      });
    }
    if (createdIds.reservationIds.length) {
      await prisma.tableReservationEnquiry.deleteMany({
        where: { id: { in: createdIds.reservationIds } },
      });
    }
    if (createdIds.contactIds.length) {
      await prisma.contactMessage.deleteMany({
        where: { id: { in: createdIds.contactIds } },
      });
    }
    if (createdIds.testimonialIds.length) {
      await prisma.testimonial.deleteMany({
        where: { id: { in: createdIds.testimonialIds } },
      });
    }
    if (createdIds.promotionIds.length) {
      await prisma.promotion.deleteMany({
        where: { id: { in: createdIds.promotionIds } },
      });
    }
    if (createdIds.galleryIds.length) {
      await prisma.galleryImage.deleteMany({
        where: { id: { in: createdIds.galleryIds } },
      });
    }
    if (createdIds.menuItemIds.length) {
      await prisma.menuItem.deleteMany({
        where: { id: { in: createdIds.menuItemIds } },
      });
    }
    if (createdIds.categoryIds.length) {
      await prisma.menuCategory.deleteMany({
        where: { id: { in: createdIds.categoryIds } },
      });
    }
    if (createdIds.diningAreaIds.length) {
      await prisma.diningArea.deleteMany({
        where: { id: { in: createdIds.diningAreaIds } },
      });
    }
    if (createdIds.roomIds.length) {
      await prisma.room.deleteMany({
        where: { id: { in: createdIds.roomIds } },
      });
    }
    if (createdIds.settingKeys.length) {
      await prisma.websiteSetting.deleteMany({
        where: { key: { in: createdIds.settingKeys } },
      });
    }
    if (createdIds.socialLinkIds.length) {
      await prisma.socialLink.deleteMany({
        where: { id: { in: createdIds.socialLinkIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("GET /api/health reports connected database and storageMode", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.ok).toBe(true);
    expect(body.data.db).toBe("connected");
    expect(["local", "cloudinary"]).toContain(body.data.storageMode);
  });

  it("filters public catalog routes and ignores admin-only query flags when unauthenticated", async () => {
    const hiddenCat = await prisma.menuCategory.create({
      data: {
        name: "Hidden Test Category",
        slug: `hidden-cat-${Date.now()}`,
        isActive: false,
      },
    });
    createdIds.categoryIds.push(hiddenCat.id);

    const biryaniCat = await prisma.menuCategory.findUniqueOrThrow({ where: { slug: "biryani" } });
    const unavailableDish = await prisma.menuItem.create({
      data: {
        categoryId: biryaniCat.id,
        name: "Hidden Seasonal Dish",
        slug: `hidden-dish-${Date.now()}`,
        description: "Hidden item that should not show publicly.",
        isAvailable: false,
      },
    });
    createdIds.menuItemIds.push(unavailableDish.id);

    const inactiveArea = await prisma.diningArea.create({
      data: {
        name: `Private Annex ${Date.now()}`,
        slug: `private-annex-${Date.now()}`,
        areaType: "INDOOR_DINING",
        description: "Inactive dining area for testing.",
        isActive: false,
      },
    });
    createdIds.diningAreaIds.push(inactiveArea.id);

    const inactiveRoom = await prisma.room.create({
      data: {
        name: "Maintenance Room",
        slug: `maintenance-room-${Date.now()}`,
        description: "Room currently offline.",
        bedConfiguration: "Queen",
        isAvailable: false,
      },
    });
    createdIds.roomIds.push(inactiveRoom.id);

    const inactiveGallery = await prisma.galleryImage.create({
      data: {
        title: "Hidden Gallery Entry",
        altText: "Hidden entry",
        category: "FOOD",
        imageUrl: "/placeholders/gallery.svg",
        isActive: false,
      },
    });
    createdIds.galleryIds.push(inactiveGallery.id);

    // Categories
    const catPublicRes = await categoriesGet(makeNextRequest("/api/categories?includeInactive=true"));
    const catPublicBody = await catPublicRes.json();
    expect(catPublicRes.status).toBe(200);
    expect(catPublicBody.data.some((c: { id: string }) => c.id === hiddenCat.id)).toBe(false);

    const catAdminRes = await categoriesGet(
      makeNextRequest("/api/categories?includeInactive=true", { cookie: adminCookie })
    );
    const catAdminBody = await catAdminRes.json();
    expect(catAdminBody.data.some((c: { id: string }) => c.id === hiddenCat.id)).toBe(true);

    // Menu filters & hidden item
    const menuPublicRes = await menuGet(
      makeNextRequest("/api/menu?category=biryani&includeUnavailable=true")
    );
    const menuPublicBody = await menuPublicRes.json();
    expect(menuPublicRes.status).toBe(200);
    expect(menuPublicBody.data.some((m: { id: string }) => m.id === unavailableDish.id)).toBe(false);
    expect(menuPublicBody.data.every((m: { price: unknown }) => m.price === null)).toBe(true);

    const menuVegRes = await menuGet(makeNextRequest("/api/menu?dietary=VEG&search=Subz"));
    const menuVegBody = await menuVegRes.json();
    expect(menuVegBody.data.length).toBeGreaterThanOrEqual(1);
    expect(menuVegBody.data.every((m: { dietaryType: string }) => m.dietaryType === "VEG")).toBe(
      true
    );

    // Dining areas
    const areasRes = await diningAreasGet(
      makeNextRequest("/api/dining-areas?includeInactive=true")
    );
    const areasBody = await areasRes.json();
    expect(areasBody.data).toHaveLength(5);
    expect(areasBody.data.some((d: { id: string }) => d.id === inactiveArea.id)).toBe(false);

    // Rooms list & single room
    const roomsRes = await roomsGet(makeNextRequest("/api/rooms?includeUnavailable=true"));
    const roomsBody = await roomsRes.json();
    expect(roomsBody.data.some((r: { id: string }) => r.id === inactiveRoom.id)).toBe(false);

    const singleHiddenRes = await roomByIdGet(makeNextRequest(`/api/rooms/${inactiveRoom.id}`), {
      params: Promise.resolve({ id: inactiveRoom.id }),
    });
    expect(singleHiddenRes.status).toBe(404);

    // Gallery
    const galleryRes = await galleryGet(
      makeNextRequest("/api/gallery?category=FOOD&includeInactive=true")
    );
    const galleryBody = await galleryRes.json();
    expect(galleryBody.data.some((g: { id: string }) => g.id === inactiveGallery.id)).toBe(false);
  });

  it("filters promotions by active status and validity window", async () => {
    const now = Date.now();
    const activePromo = await prisma.promotion.create({
      data: {
        title: "Active Seasonal Menu",
        slug: `active-promo-${now}`,
        description: "Seasonal dishes available for lunch and dinner.",
        isActive: true,
        startsAt: new Date(now - 60_000),
        endsAt: new Date(now + 86_400_000),
      },
    });
    const expiredPromo = await prisma.promotion.create({
      data: {
        title: "Expired Promo",
        slug: `expired-promo-${now}`,
        description: "Old promotion already ended.",
        isActive: true,
        endsAt: new Date(now - 60_000),
      },
    });
    const inactivePromo = await prisma.promotion.create({
      data: {
        title: "Draft Promo",
        slug: `draft-promo-${now}`,
        description: "Not yet published.",
        isActive: false,
      },
    });
    createdIds.promotionIds.push(activePromo.id, expiredPromo.id, inactivePromo.id);

    const res = await promotionsGet(makeNextRequest("/api/promotions?includeInactive=true"));
    const body = await res.json();
    expect(res.status).toBe(200);
    const returnedIds = body.data.map((p: { id: string }) => p.id);
    expect(returnedIds).toContain(activePromo.id);
    expect(returnedIds).not.toContain(expiredPromo.id);
    expect(returnedIds).not.toContain(inactivePromo.id);
  });

  it("never leaks private settings, inactive social links, or moderatorNotes on public endpoints", async () => {
    const privateKey = `private.secret.${Date.now()}`;
    await prisma.websiteSetting.create({
      data: {
        key: privateKey,
        category: "internal",
        valueJson: { secretToken: "top-secret-do-not-leak" },
        isPublic: false,
      },
    });
    createdIds.settingKeys.push(privateKey);

    const inactiveSocial = await prisma.socialLink.create({
      data: {
        platform: "INSTAGRAM",
        label: "Hidden Draft IG",
        url: "https://instagram.com/draft",
        isActive: false,
      },
    });
    createdIds.socialLinkIds.push(inactiveSocial.id);

    const settingsRes = await settingsGet(makeNextRequest("/api/settings?includeInactive=true"));
    const settingsBody = await settingsRes.json();
    expect(settingsRes.status).toBe(200);
    expect(Object.keys(settingsBody.data.imageSlots)).toHaveLength(11);
    expect(
      settingsBody.data.websiteSettings.some((s: { key: string }) => s.key === privateKey)
    ).toBe(false);
    expect(
      settingsBody.data.socialLinks.some((s: { id: string }) => s.id === inactiveSocial.id)
    ).toBe(false);
    for (const setting of settingsBody.data.websiteSettings) {
      expect(setting).not.toHaveProperty("updatedByAdminId");
    }

    // Testimonials: create PENDING + APPROVED with moderatorNotes
    const pendingT = await prisma.testimonial.create({
      data: {
        guestName: "Pending Guest",
        comment: "Waiting for staff moderation.",
        status: "PENDING",
        moderatorNotes: "INTERNAL_PENDING_NOTE",
      },
    });
    const approvedT = await prisma.testimonial.create({
      data: {
        guestName: "Approved Guest",
        comment: "Lovely dinner at Cottage Dining.",
        rating: 5,
        status: "APPROVED",
        moderatorNotes: "INTERNAL_APPROVED_NOTE",
      },
    });
    createdIds.testimonialIds.push(pendingT.id, approvedT.id);

    const tPublicRes = await testimonialsGet(
      makeNextRequest("/api/testimonials?scope=all&status=PENDING")
    );
    const tPublicBody = await tPublicRes.json();
    expect(tPublicRes.status).toBe(200);
    expect(tPublicBody.data.some((t: { id: string }) => t.id === pendingT.id)).toBe(false);
    const foundApproved = tPublicBody.data.find((t: { id: string }) => t.id === approvedT.id);
    expect(foundApproved).toBeDefined();
    expect(foundApproved).not.toHaveProperty("moderatorNotes");
    expect(foundApproved).not.toHaveProperty("moderatedByAdminId");
    expect(foundApproved).not.toHaveProperty("userId");
  });

  it("blocks unauthenticated access to protected admin/enquiry GET endpoints with 401", async () => {
    const endpoints = [
      roomEnquiriesGet(makeNextRequest("/api/room-enquiries")),
      reservationsGet(makeNextRequest("/api/reservations")),
      contactGet(makeNextRequest("/api/contact")),
      adminSummaryGet(makeNextRequest("/api/admin")),
      adminMeGet(makeNextRequest("/api/admin/auth/me")),
      adminUsersGet(makeNextRequest("/api/admin/users")),
    ];

    const responses = await Promise.all(endpoints);
    for (const res of responses) {
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.ok).toBe(false);
      expect(body.error.code).toBe("UNAUTHORIZED");
    }
  });

  it("rejects invalid Zod payloads (400), sanitizes XSS, and returns 429 with Retry-After on spam", async () => {
    // Zod validation failures
    const badContact = await contactPost(
      makeNextRequest("/api/contact", {
        method: "POST",
        body: { senderName: "A", message: "short" },
      })
    );
    expect(badContact.status).toBe(400);

    const badTestimonial = await testimonialsPost(
      makeNextRequest("/api/testimonials", {
        method: "POST",
        body: { guestName: "B", rating: 9, comment: "bad" },
      })
    );
    expect(badTestimonial.status).toBe(400);

    // Valid sanitized contact submission
    const cleanContactRes = await contactPost(
      makeNextRequest("/api/contact", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.10" },
        body: {
          senderName: "<script>alert(1)</script>Rahul",
          email: "RAHUL@Example.com",
          message: "Hello <b>Relax</b> team, asking about cottage dining.",
        },
      })
    );
    expect(cleanContactRes.status).toBe(201);
    const cleanContactBody = await cleanContactRes.json();
    createdIds.contactIds.push(cleanContactBody.data.id);
    expect(cleanContactBody.data.senderName).not.toContain("<");
    expect(cleanContactBody.data.status).toBe("PENDING");
    expect(cleanContactBody.data).not.toHaveProperty("internalNotes");

    // Rate limit enforcement (5/10m per IP) on /api/testimonials
    const spamIp = "203.0.113.77";
    for (let i = 0; i < 5; i += 1) {
      const res = await testimonialsPost(
        makeNextRequest("/api/testimonials", {
          method: "POST",
          headers: { "x-forwarded-for": spamIp },
          body: {
            guestName: `Guest ${i}`,
            comment: "Great biryani and warm service during our visit.",
          },
        })
      );
      expect(res.status).toBe(201);
      const json = await res.json();
      createdIds.testimonialIds.push(json.data.id);
      expect(json.data.status).toBe("PENDING");
      expect(json.data.isFeatured).toBe(false);
    }

    const blockedTestimonial = await testimonialsPost(
      makeNextRequest("/api/testimonials", {
        method: "POST",
        headers: { "x-forwarded-for": spamIp },
        body: {
          guestName: "Guest 6",
          comment: "Sixth request in window should be rate limited.",
        },
      })
    );
    expect(blockedTestimonial.status).toBe(429);
    expect(blockedTestimonial.headers.get("Retry-After")).toBeTruthy();
    expect(blockedTestimonial.headers.get("X-RateLimit-Remaining")).toBe("0");

    // Rate limit enforcement on /api/room-enquiries and /api/reservations
    const checkIn = futureIstDate(10);
    const checkOut = futureIstDate(11);
    for (let i = 0; i < 5; i += 1) {
      const res = await roomEnquiriesPost(
        makeNextRequest("/api/room-enquiries", {
          method: "POST",
          headers: { "x-forwarded-for": "203.0.113.88" },
          body: {
            guestName: `Room Guest ${i}`,
            contactNumber: `987654321${i}`,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            guestsCount: 2,
          },
        })
      );
      expect(res.status).toBe(201);
      const json = await res.json();
      createdIds.roomEnquiryIds.push(json.data.id);
    }
    const blockedRoom = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.88" },
        body: {
          guestName: "Room Guest 6",
          contactNumber: "9876543219",
          checkInDate: checkIn,
          checkOutDate: checkOut,
          guestsCount: 2,
        },
      })
    );
    expect(blockedRoom.status).toBe(429);
    expect(blockedRoom.headers.get("Retry-After")).toBeTruthy();

    for (let i = 0; i < 5; i += 1) {
      const res = await reservationsPost(
        makeNextRequest("/api/reservations", {
          method: "POST",
          headers: { "x-forwarded-for": "203.0.113.99" },
          body: {
            guestName: `Table Guest ${i}`,
            contactNumber: `912345678${i}`,
            preferredDate: futureIstDate(3),
            preferredTime: "20:00",
            guestsCount: 4,
          },
        })
      );
      expect(res.status).toBe(201);
      const json = await res.json();
      createdIds.reservationIds.push(json.data.id);
    }
    const blockedRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.99" },
        body: {
          guestName: "Table Guest 6",
          contactNumber: "9123456789",
          preferredDate: futureIstDate(3),
          preferredTime: "20:00",
          guestsCount: 4,
        },
      })
    );
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get("Retry-After")).toBeTruthy();

    // Reset works cleanly
    resetRateLimiter();
    const afterReset = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.99" },
        body: {
          guestName: "Table Guest After Reset",
          contactNumber: "9998887776",
          preferredDate: futureIstDate(4),
          preferredTime: "19:30",
          guestsCount: 2,
        },
      })
    );
    expect(afterReset.status).toBe(201);
    createdIds.reservationIds.push((await afterReset.json()).data.id);
  });
});
