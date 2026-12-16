import { beforeAll, describe, expect, it } from "vitest";
import { verifyPassword } from "@/lib/auth";
import {
  prisma,
  resetAndSeedDatabase,
  runSeedScript,
} from "./helpers";

describe("Schema (16 entities) & Seed Contract (Idempotency + R4 Authenticity)", () => {
  beforeAll(async () => {
    await resetAndSeedDatabase();
  });

  it("verifies all 16 Prisma entities exist and are queryable", async () => {
    const counts = await Promise.all([
      prisma.user.count(),
      prisma.adminUser.count(),
      prisma.menuCategory.count(),
      prisma.menuItem.count(),
      prisma.diningArea.count(),
      prisma.room.count(),
      prisma.roomAvailability.count(),
      prisma.bookingEnquiry.count(),
      prisma.tableReservationEnquiry.count(),
      prisma.galleryImage.count(),
      prisma.testimonial.count(),
      prisma.promotion.count(),
      prisma.contactMessage.count(),
      prisma.businessInformation.count(),
      prisma.socialLink.count(),
      prisma.websiteSettings.count(),
    ]);

    expect(counts).toHaveLength(16);
    expect(counts).toEqual([
      0, // users
      2, // admin_users
      7, // menu_categories
      15, // menu_items
      6, // dining_areas
      2, // rooms
      0, // room_availability
      0, // booking_enquiries
      0, // table_reservation_enquiries
      9, // gallery_images
      0, // testimonials (R4: 0 seeded reviews)
      0, // promotions (R4: 0 seeded promotions)
      0, // contact_messages
      1, // business_information
      4, // social_links
      7, // website_settings
    ]);
  });

  it("is strictly idempotent when prisma/seed.ts runs repeatedly", async () => {
    runSeedScript();

    expect(await prisma.adminUser.count()).toBe(2);
    expect(await prisma.menuCategory.count()).toBe(7);
    expect(await prisma.menuItem.count()).toBe(15);
    expect(await prisma.diningArea.count()).toBe(6);
    expect(await prisma.room.count()).toBe(2);
    expect(await prisma.galleryImage.count()).toBe(9);
    expect(await prisma.testimonial.count()).toBe(0);
    expect(await prisma.promotion.count()).toBe(0);
    expect(await prisma.businessInformation.count()).toBe(1);
    expect(await prisma.socialLink.count()).toBe(4);
    expect(await prisma.websiteSettings.count()).toBe(7);
  });

  it("seeds valid ADMIN and STAFF users with hashed passwords", async () => {
    const admin = await prisma.adminUser.findUnique({
      where: { email: (process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local").toLowerCase() },
    });
    const staff = await prisma.adminUser.findUnique({
      where: { email: (process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local").toLowerCase() },
    });

    expect(admin).not.toBeNull();
    expect(admin?.role).toBe("ADMIN");
    expect(admin?.isActive).toBe(true);
    expect(
      await verifyPassword(
        process.env.SEED_ADMIN_PASSWORD || "RelaxAdmin!2026",
        admin!.passwordHash
      )
    ).toBe(true);

    expect(staff).not.toBeNull();
    expect(staff?.role).toBe("STAFF");
    expect(staff?.isActive).toBe(true);
    expect(
      await verifyPassword(
        process.env.SEED_STAFF_PASSWORD || "RelaxStaff!2026",
        staff!.passwordHash
      )
    ).toBe(true);
  });

  it("enforces R4 authenticity: zero fabricated prices, room counts, capacities, phone/hours, reviews, or alcohol claims", async () => {
    const items = await prisma.menuItem.findMany();
    expect(items.every((item) => item.priceInPaise === null && item.priceDisplayLabel === null)).toBe(
      true
    );

    const areas = await prisma.diningArea.findMany();
    expect(areas.map((a) => a.slug).sort()).toEqual([
      "ac-dining-1",
      "ac-dining-2",
      "bar-social",
      "cottage-dining",
      "garden-lawn",
      "indoor-dining-3",
    ]);
    expect(
      areas.every(
        (a) => a.capacity === null && a.minPartySize === null && a.maxPartySize === null
      )
    ).toBe(true);

    const barArea = areas.find((a) => a.slug === "bar-social");
    expect(barArea?.isReservable).toBe(false);

    const rooms = await prisma.room.findMany();
    expect(
      rooms.every(
        (r) =>
          r.totalUnits === null &&
          r.pricePerNightInPaise === null &&
          r.maxAdults === null &&
          r.maxChildren === null &&
          r.maxOccupancy === null
      )
    ).toBe(true);

    const gallery = await prisma.galleryImage.findMany();
    const galleryCategories = new Set(gallery.map((g) => g.category));
    expect(galleryCategories.size).toBe(9);
    expect(gallery.every((g) => g.storageProvider === "PLACEHOLDER")).toBe(true);

    const biz = await prisma.businessInformation.findUnique({
      where: { singletonKey: "default" },
    });
    expect(biz).toMatchObject({
      businessName: "Relax",
      locality: "Tehatta",
      district: "Nadia",
      state: "West Bengal",
      country: "India",
      addressLine: null,
      primaryPhone: null,
      whatsappNumber: null,
      publicEmail: null,
      googleMapsUrl: null,
      googleMapsEmbedUrl: null,
      openingHours: [],
      checkInTime: null,
      checkOutTime: null,
    });

    // Bar & social copy must not fabricate alcohol/cocktail/liquor price lists
    const barSetting = await prisma.websiteSettings.findUnique({
      where: { key: "bar_social_config" },
    });
    const barCombinedText = JSON.stringify({
      barArea,
      barSummary: biz?.barSocialSummary,
      barDisclaimer: biz?.barSocialDisclaimer,
      barSetting: barSetting?.value,
    }).toLowerCase();

    for (const forbiddenTerm of ["whisky", "vodka", "cocktail", "beer", "wine", "₹"]) {
      expect(barCombinedText).not.toContain(forbiddenTerm);
    }

    // Future ordering & operations hooks disabled by default and private
    const orderingSetting = await prisma.websiteSettings.findUnique({
      where: { key: "ordering_config" },
    });
    expect(orderingSetting?.isPublic).toBe(false);
    expect(orderingSetting?.adminOnly).toBe(true);
    expect(orderingSetting?.value).toMatchObject({
      onlineOrderingEnabled: false,
      onlinePaymentsEnabled: false,
    });
  });

  it("enforces schema relational integrity (Restrict on category with items, Cascade on RoomAvailability, unique constraints)", async () => {
    const biryaniCat = await prisma.menuCategory.findUniqueOrThrow({
      where: { slug: "biryani" },
    });
    await expect(
      prisma.menuCategory.delete({ where: { id: biryaniCat.id } })
    ).rejects.toThrow();

    const tempRoom = await prisma.room.create({
      data: {
        name: "Temp Suite",
        slug: "temp-suite-cascade",
        roomType: "Suite",
      },
    });
    const availDate = new Date("2028-08-01T00:00:00.000Z");
    await prisma.roomAvailability.create({
      data: {
        roomId: tempRoom.id,
        date: availDate,
        status: "LIMITED",
        availableUnits: 1,
      },
    });
    await expect(
      prisma.roomAvailability.create({
        data: {
          roomId: tempRoom.id,
          date: availDate,
          status: "AVAILABLE",
        },
      })
    ).rejects.toThrow();

    await prisma.room.delete({ where: { id: tempRoom.id } });
    expect(
      await prisma.roomAvailability.count({ where: { roomId: tempRoom.id } })
    ).toBe(0);
  });
});
