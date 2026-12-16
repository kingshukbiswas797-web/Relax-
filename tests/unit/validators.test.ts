import { describe, expect, it } from "vitest";
import {
  ADMIN_ONLY_SETTING_KEYS,
  ALLOWED_WEBSITE_SETTING_KEYS,
  adminLoginSchema,
  createAdminUserSchema,
  createContactMessageSchema,
  createDiningAreaSchema,
  createGalleryImageSchema,
  createMenuCategorySchema,
  createMenuItemSchema,
  createPromotionSchema,
  createRoomEnquirySchema,
  createRoomSchema,
  createTableReservationSchema,
  createTestimonialSchema,
  emailSchema,
  isAdminOnlySettingKey,
  isAllowedWebsiteSettingKey,
  isoDateSchema,
  moderateTestimonialSchema,
  optionalBooleanQuerySchema,
  optionalSafeUrlInputSchema,
  paginationQuerySchema,
  parseWebsiteSettingValue,
  patchSettingsPayloadSchema,
  phoneSchema,
  safeUrlSchema,
  sanitizedString,
  slugSchema,
  updateAdminUserSchema,
  updateBusinessInfoSchema,
  updateMenuCategorySchema,
  updateMenuItemSchema,
  updateRoomEnquirySchema,
  updateTableReservationSchema,
  upsertRoomAvailabilitySchema,
} from "@/lib/validators";

describe("Common validators", () => {
  it("sanitizes HTML and trims strings", () => {
    const schema = sanitizedString({ min: 2, max: 50 });
    expect(schema.parse("  <b>Relax</b>   Tehatta  ")).toBe("Relax Tehatta");
    expect(() => schema.parse("<i> </i>")).toThrow();
  });

  it("validates safe URLs and rejects dangerous schemes", () => {
    expect(safeUrlSchema.parse("https://example.com/menu")).toBe("https://example.com/menu");
    expect(safeUrlSchema.parse("/placeholders/hero.svg")).toBe("/placeholders/hero.svg");
    expect(() => safeUrlSchema.parse("javascript:alert(1)")).toThrow();
    expect(() => safeUrlSchema.parse("data:text/html,<script>alert(1)</script>")).toThrow();
    expect(() => safeUrlSchema.parse("//evil.example.com")).toThrow();

    expect(optionalSafeUrlInputSchema.parse("")).toBeNull();
    expect(optionalSafeUrlInputSchema.parse(null)).toBeNull();
    expect(() => optionalSafeUrlInputSchema.parse("vbscript:msgbox(1)")).toThrow();
  });

  it("validates phone numbers, emails, slugs, ISO dates, pagination, and booleans", () => {
    expect(phoneSchema.parse("+91 98765 43210")).toBe("+91 98765 43210");
    expect(() => phoneSchema.parse("12345")).toThrow();
    expect(() => phoneSchema.parse("abcdefghij")).toThrow();

    expect(emailSchema.parse("  Guest@Example.COM  ")).toBe("guest@example.com");
    expect(() => emailSchema.parse("not-an-email")).toThrow();

    expect(isoDateSchema.parse("2027-02-28")).toBe("2027-02-28");
    expect(() => isoDateSchema.parse("2027-02-30")).toThrow();

    expect(slugSchema.parse("AC-Dining-1")).toBe("ac-dining-1");
    expect(() => slugSchema.parse("bad slug!")).toThrow();

    expect(paginationQuerySchema.parse({ page: "2", pageSize: "15" })).toEqual({
      page: 2,
      pageSize: 15,
    });

    expect(optionalBooleanQuerySchema.parse("true")).toBe(true);
    expect(optionalBooleanQuerySchema.parse("0")).toBe(false);
    expect(optionalBooleanQuerySchema.parse(undefined)).toBeUndefined();
  });
});

describe("Menu, Dining & Room validators", () => {
  it("validates menu category & menu item payloads with R4 nullable prices", () => {
    const cat = createMenuCategorySchema.parse({
      name: "Biryani",
      slug: "biryani",
      isFeatured: true,
    });
    expect(cat.name).toBe("Biryani");
    expect(() => updateMenuCategorySchema.parse({})).toThrow();

    const item = createMenuItemSchema.parse({
      categoryId: "cat_1",
      name: "Relax Signature Mutton Dum Biryani",
      priceInPaise: null,
      dietaryType: "NON_VEG",
      specialTags: ["  Slow Cooked  ", "Slow Cooked", "<b>Signature</b>"],
    });
    expect(item.priceInPaise).toBeNull();
    expect(item.specialTags).toEqual(["Slow Cooked", "Signature"]);
    expect(() => updateMenuItemSchema.parse({})).toThrow();
  });

  it("validates dining areas and table reservation schemas", () => {
    const area = createDiningAreaSchema.parse({
      name: "Cottage Dining",
      areaType: "COTTAGE_DINING",
      capacity: null,
    });
    expect(area.capacity).toBeNull();

    const res = createTableReservationSchema.parse({
      guestName: "Ananya Sen",
      guestPhone: "+91 98300 12345",
      reservationDate: "2028-05-20",
      preferredTimeSlot: "Dinner 7:30 PM",
      partySize: 4,
    });
    expect(res.partySize).toBe(4);
    expect(() =>
      createTableReservationSchema.parse({
        guestName: "Ananya Sen",
        guestPhone: "9830012345",
        reservationDate: "2028-05-20",
        preferredTimeSlot: "Dinner",
        partySize: 101,
      })
    ).toThrow();

    expect(() => updateTableReservationSchema.parse({})).toThrow();
    expect(updateTableReservationSchema.parse({ status: "CONTACTED" })).toEqual({
      status: "CONTACTED",
    });
  });

  it("validates room, availability, and room enquiry schemas", () => {
    const room = createRoomSchema.parse({
      name: "AC Family Room",
      roomType: "Family AC",
      totalUnits: null,
      pricePerNightInPaise: null,
    });
    expect(room.totalUnits).toBeNull();
    expect(room.pricePerNightInPaise).toBeNull();

    expect(
      upsertRoomAvailabilitySchema.parse({
        startDate: "2028-06-01",
        endDate: "2028-06-05",
        status: "LIMITED",
        availableUnits: 2,
      })
    ).toMatchObject({ status: "LIMITED", availableUnits: 2 });

    expect(
      upsertRoomAvailabilitySchema.parse({
        entries: [{ date: "2028-06-01", status: "UNAVAILABLE" }],
      })
    ).toMatchObject({ entries: [{ date: "2028-06-01", status: "UNAVAILABLE" }] });

    const enquiry = createRoomEnquirySchema.parse({
      guestName: "Subhajit Roy",
      guestPhone: "9876543210",
      checkInDate: "2028-07-01",
      checkOutDate: "2028-07-03",
      adultsCount: 2,
      childrenCount: 1,
    });
    expect(enquiry.roomsRequested).toBe(1);
    expect(() => updateRoomEnquirySchema.parse({})).toThrow();
  });
});

describe("Content, Settings & Admin validators", () => {
  it("validates gallery, testimonials, promotions, and contact messages", () => {
    const gallery = createGalleryImageSchema.parse({
      title: "Garden Lawn",
      altText: "Garden and lawn view",
      category: "GARDEN_LAWN",
      imageUrl: "/placeholders/garden_lawn.svg",
    });
    expect(gallery.storageProvider).toBe("LOCAL");

    const review = createTestimonialSchema.parse({
      guestName: "Ritwik Ghosh",
      rating: "5",
      comment: "  <p>Wonderful biryani and peaceful garden ambience in Tehatta.</p> ",
    });
    expect(review.rating).toBe(5);
    expect(review.comment).toBe("Wonderful biryani and peaceful garden ambience in Tehatta.");
    expect(() =>
      createTestimonialSchema.parse({
        guestName: "Ritwik",
        rating: 6,
        comment: "Great place to visit with family.",
      })
    ).toThrow();
    expect(() => moderateTestimonialSchema.parse({})).toThrow();

    const promo = createPromotionSchema.parse({
      title: "Winter Lawn Evenings",
      summary: "Seasonal family dining gathering in our garden lawn.",
      startsAt: "2028-01-01T00:00:00.000Z",
    });
    expect(promo.startsAt).toBeInstanceOf(Date);

    // Contact requires at least email or phone
    expect(() =>
      createContactMessageSchema.parse({
        senderName: "Koushik Das",
        subject: "Family Dinner Enquiry",
        message: "We would like to ask about cottage dining for next Sunday.",
      })
    ).toThrow();

    const contact = createContactMessageSchema.parse({
      senderName: "Koushik Das",
      senderEmail: "KOUSHIK@EXAMPLE.COM",
      subject: "Family Dinner Enquiry",
      message: "We would like to ask about cottage dining for next Sunday.",
    });
    expect(contact.senderEmail).toBe("koushik@example.com");
  });

  it("enforces strict WebsiteSettings allowlist, adminOnly keys, and slot key validation", () => {
    expect(ALLOWED_WEBSITE_SETTING_KEYS).toContain("hero_content");
    expect(ADMIN_ONLY_SETTING_KEYS.has("seo_global")).toBe(true);
    expect(ADMIN_ONLY_SETTING_KEYS.has("ordering_config")).toBe(true);
    expect(ADMIN_ONLY_SETTING_KEYS.has("operational_flags")).toBe(true);

    expect(isAllowedWebsiteSettingKey("hero_content")).toBe(true);
    expect(isAllowedWebsiteSettingKey("unknown_key")).toBe(false);
    expect(isAdminOnlySettingKey("hero_content")).toBe(false);
    expect(isAdminOnlySettingKey("ordering_config")).toBe(true);

    const parsedHero = parseWebsiteSettingValue("hero_content", {
      eyebrow: "Tehatta, Nadia",
      headline: "Welcome to Relax",
      subheadline: "Warm dining & family stays.",
      primaryCtaLabel: "Explore Menu",
      primaryCtaHref: "/menu",
      secondaryCtaLabel: "Rooms",
      secondaryCtaHref: "/rooms",
    });
    expect(parsedHero).toMatchObject({ headline: "Welcome to Relax" });

    expect(() =>
      parseWebsiteSettingValue("image_slots", {
        non_existent_slot: { url: "/placeholders/hero.svg" },
      })
    ).toThrow();

    expect(
      parseWebsiteSettingValue("image_slots", {
        hero: { url: "/placeholders/hero.svg", alt: "Hero slot" },
      })
    ).toEqual({
      hero: { url: "/placeholders/hero.svg", alt: "Hero slot" },
    });

    expect(() =>
      updateBusinessInfoSchema.parse({
        businessName: "Relax",
        unexpectedExtraField: "nope",
      })
    ).toThrow();

    expect(() => patchSettingsPayloadSchema.parse({})).toThrow();
  });

  it("validates admin login and user management schemas", () => {
    expect(
      adminLoginSchema.parse({
        email: " ADMIN@RELAXTEHATTA.LOCAL ",
        password: "secret",
      })
    ).toEqual({
      email: "admin@relaxtehatta.local",
      password: "secret",
    });

    expect(() =>
      createAdminUserSchema.parse({
        name: "Staff Member",
        email: "staff@relaxtehatta.local",
        password: "short",
      })
    ).toThrow();

    const adminUser = createAdminUserSchema.parse({
      name: "Staff Member",
      email: "staff@relaxtehatta.local",
      password: "ValidPassword123",
    });
    expect(adminUser.role).toBe("STAFF");
    expect(() => updateAdminUserSchema.parse({})).toThrow();
  });
});
