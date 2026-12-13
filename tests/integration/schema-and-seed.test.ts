import { GalleryCategory } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  SEED_ADMIN_EMAIL,
  SEED_ADMIN_PASSWORD,
  SEED_STAFF_EMAIL,
  SEED_STAFF_PASSWORD,
  runSeedScript,
} from "./helpers";

const EXPECTED_TABLES = [
  "users",
  "admin_users",
  "menu_categories",
  "menu_items",
  "dining_areas",
  "rooms",
  "room_availability",
  "booking_enquiries",
  "table_reservation_enquiries",
  "gallery_images",
  "testimonials",
  "promotions",
  "contact_messages",
  "business_information",
  "social_links",
  "website_settings",
] as const;

describe("PostgreSQL schema, constraints & idempotent R5 seed", () => {
  beforeAll(() => {
    // Run seed twice sequentially to prove idempotency
    runSeedScript();
    runSeedScript();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("contains all 16 normalized PostgreSQL tables", async () => {
    const rows = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `;
    const names = new Set(rows.map((r) => r.table_name));
    for (const expected of EXPECTED_TABLES) {
      expect(names.has(expected), `Missing table: ${expected}`).toBe(true);
    }
  });

  it("satisfies all R5 seed invariants without fabricated data", async () => {
    // Admin & Staff accounts
    const admin = await prisma.adminUser.findUnique({ where: { email: SEED_ADMIN_EMAIL } });
    const staff = await prisma.adminUser.findUnique({ where: { email: SEED_STAFF_EMAIL } });
    expect(admin?.role).toBe("ADMIN");
    expect(admin?.isActive).toBe(true);
    expect(verifyPassword(SEED_ADMIN_PASSWORD, admin!.passwordHash)).toBe(true);
    expect(staff?.role).toBe("STAFF");
    expect(staff?.isActive).toBe(true);
    expect(verifyPassword(SEED_STAFF_PASSWORD, staff!.passwordHash)).toBe(true);

    // Exact 7 Menu Categories
    const categories = await prisma.menuCategory.findMany({
      orderBy: { displayOrder: "asc" },
    });
    expect(categories).toHaveLength(7);
    expect(categories.map((c) => c.slug)).toEqual([
      "biryani",
      "indian",
      "tandoor",
      "chinese",
      "pizza",
      "burgers",
      "special-recommendations",
    ]);

    // Menu Items: price MUST be null (never fabricated)
    const menuItems = await prisma.menuItem.findMany();
    expect(menuItems.length).toBeGreaterThanOrEqual(7);
    for (const item of menuItems) {
      expect(item.price).toBeNull();
    }

    // Exact 5 Dining Areas with null capacity
    const diningAreas = await prisma.diningArea.findMany({
      orderBy: { displayOrder: "asc" },
    });
    expect(diningAreas).toHaveLength(5);
    expect(diningAreas.map((d) => d.name)).toEqual([
      "AC Dining 1",
      "AC Dining 2",
      "Indoor Dining 3",
      "Cottage Dining",
      "Garden and Lawn",
    ]);
    for (const area of diningAreas) {
      expect(area.capacity).toBeNull();
    }

    // Rooms: zero fabricated tariffs or unit counts
    const rooms = await prisma.room.findMany();
    expect(rooms.length).toBeGreaterThanOrEqual(2);
    for (const room of rooms) {
      expect(room.pricePerNight).toBeNull();
      expect(room.totalUnits).toBeNull();
      expect(room.maxOccupancy).toBeNull();
      expect(room.roomNumber).toBeNull();
      expect(room.isAc).toBe(true);
    }

    // Gallery: all 9 GalleryCategory enum values covered
    const galleryImages = await prisma.galleryImage.findMany({ where: { isActive: true } });
    const coveredCategories = new Set(galleryImages.map((g) => g.category));
    for (const cat of Object.values(GalleryCategory)) {
      expect(coveredCategories.has(cat), `Missing gallery seed for ${cat}`).toBe(true);
    }

    // Testimonials & Promotions: 0 pre-seeded rows
    expect(await prisma.testimonial.count()).toBe(0);
    expect(await prisma.promotion.count()).toBe(0);

    // BusinessInformation: honest nulls for unconfigured fields
    const biz = await prisma.businessInformation.findUnique({ where: { id: "primary" } });
    expect(biz?.name).toBe("Relax");
    expect(biz?.locality).toBe("Tehatta");
    expect(biz?.phonePrimary).toBeNull();
    expect(biz?.whatsappNumber).toBeNull();
    expect(biz?.emailPublic).toBeNull();
    expect(biz?.openingHoursSummary).toBeNull();

    // SocialLinks: zero fabricated social handles (only Google Maps)
    const socialLinks = await prisma.socialLink.findMany();
    expect(socialLinks.length).toBeLessThanOrEqual(1);
    if (socialLinks[0]) {
      expect(socialLinks[0].platform).toBe("GOOGLE_MAPS");
    }

    // WebsiteSettings: 4 core keys seeded
    const settings = await prisma.websiteSetting.findMany();
    const settingKeys = new Set(settings.map((s) => s.key));
    expect(settingKeys.has("images.slots")).toBe(true);
    expect(settingKeys.has("homepage.sections")).toBe(true);
    expect(settingKeys.has("bar_social.content")).toBe(true);
    expect(settingKeys.has("seo.defaults")).toBe(true);
  });

  it("enforces unique, restrict, and cascade relational constraints", async () => {
    // Unique constraint on MenuCategory.slug
    await expect(
      prisma.menuCategory.create({
        data: {
          name: "Duplicate Biryani",
          slug: "biryani",
        },
      })
    ).rejects.toMatchObject({ code: "P2002" });

    // Restrict delete on MenuCategory that has items
    const biryaniCat = await prisma.menuCategory.findUniqueOrThrow({
      where: { slug: "biryani" },
    });
    await expect(
      prisma.menuCategory.delete({
        where: { id: biryaniCat.id },
      })
    ).rejects.toMatchObject({ code: "P2003" });

    // Unique (roomId, date) and cascade delete on Room -> RoomAvailability
    const tempRoom = await prisma.room.create({
      data: {
        name: "Constraint Check Room",
        slug: `constraint-room-${Date.now()}`,
        description: "Temporary room for foreign key cascade verification.",
        bedConfiguration: "Queen Bed",
      },
    });
    const availDate = new Date("2027-01-15T00:00:00.000Z");
    await prisma.roomAvailability.create({
      data: {
        roomId: tempRoom.id,
        date: availDate,
        status: "BLOCKED",
      },
    });
    await expect(
      prisma.roomAvailability.create({
        data: {
          roomId: tempRoom.id,
          date: availDate,
          status: "BOOKED",
        },
      })
    ).rejects.toMatchObject({ code: "P2002" });

    await prisma.room.delete({ where: { id: tempRoom.id } });
    const orphaned = await prisma.roomAvailability.count({
      where: { roomId: tempRoom.id },
    });
    expect(orphaned).toBe(0);
  });
});
