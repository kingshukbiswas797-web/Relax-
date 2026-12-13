import { describe, expect, it } from "vitest";
import {
  STAFF_EDITABLE_SETTING_KEYS,
  adminLoginSchema,
  adminUserCreateSchema,
  adminUserUpdateSchema,
  contactCreateSchema,
  diningAreaCreateSchema,
  galleryCreateSchema,
  menuCategoryCreateSchema,
  menuItemCreateSchema,
  menuQuerySchema,
  promotionCreateSchema,
  roomAvailabilityPutSchema,
  roomCreateSchema,
  roomEnquiryCreateSchema,
  settingsPatchSchema,
  tableReservationCreateSchema,
  testimonialCreateSchema,
  testimonialModerateSchema,
} from "@/lib/validators";

describe("validators — menu & categories", () => {
  it("validates menu category & menu item with nullable price and sanitization", () => {
    const cat = menuCategoryCreateSchema.parse({
      name: "  <b>Biryani</b> ",
      slug: "Special Biryani!",
      isFeatured: true,
    });
    expect(cat.name).toBe("bBiryani/b");
    expect(cat.slug).toBe("special-biryani");

    const item = menuItemCreateSchema.parse({
      categoryId: "cat-1",
      name: "Relax Signature Mutton Biryani",
      description: "Slow-cooked aromatic dum biryani served with raita.",
      price: null,
      priceNote: "Price to be updated in CMS",
      dietaryType: "NON_VEG",
      imageUrl: "/placeholders/signature_biryani.svg",
    });
    expect(item.price).toBeNull();
    expect(item.currency).toBe("INR");
    expect(item.dietaryType).toBe("NON_VEG");
  });

  it("rejects invalid menu query limits, negative prices, and unknown dietary types", () => {
    expect(
      menuItemCreateSchema.safeParse({
        categoryId: "cat-1",
        name: "Dal",
        description: "Too",
        price: -10,
      }).success
    ).toBe(false);

    expect(
      menuItemCreateSchema.safeParse({
        categoryId: "cat-1",
        name: "Test Dish",
        description: "Valid description here",
        dietaryType: "KETO",
      }).success
    ).toBe(false);

    expect(menuQuerySchema.safeParse({ limit: 100 }).success).toBe(false);
    expect(menuQuerySchema.parse({}).limit).toBe(24);
  });
});

describe("validators — rooms, availability & room enquiries", () => {
  it("accepts honest null room inventory/pricing and rejects invalid URLs", () => {
    const room = roomCreateSchema.parse({
      name: "Family AC Room",
      description: "Comfortable family AC stay at Relax, Tehatta.",
      bedConfiguration: "2 Double Beds",
      maxOccupancy: null,
      totalUnits: null,
      pricePerNight: null,
      photos: ["/placeholders/rooms.svg"],
    });
    expect(room.pricePerNight).toBeNull();
    expect(room.totalUnits).toBeNull();

    expect(
      roomCreateSchema.safeParse({
        name: "Family AC Room",
        description: "Comfortable family AC stay at Relax, Tehatta.",
        bedConfiguration: "2 Double Beds",
        photos: ["javascript:alert(1)"],
      }).success
    ).toBe(false);
  });

  it("validates roomAvailabilityPutSchema requires dates[] or startDate+endDate", () => {
    expect(
      roomAvailabilityPutSchema.safeParse({
        status: "BLOCKED",
      }).success
    ).toBe(false);

    expect(
      roomAvailabilityPutSchema.safeParse({
        startDate: "2026-08-01",
        endDate: "2026-08-03",
        status: "BOOKED",
        unitsAvailable: 0,
      }).success
    ).toBe(true);
  });

  it("validates roomEnquiryCreateSchema phone, dates, and optional roomId", () => {
    const parsed = roomEnquiryCreateSchema.parse({
      roomId: "   ",
      guestName: "Suman Ghosh",
      contactNumber: "+91 98765-43210",
      guestEmail: "SUMAN@Example.com",
      checkInDate: "2026-08-10",
      checkOutDate: "2026-08-12",
      guestsCount: 3,
    });
    expect(parsed.roomId).toBeNull();
    expect(parsed.contactNumber).toBe("+919876543210");
    expect(parsed.guestEmail).toBe("suman@example.com");

    expect(
      roomEnquiryCreateSchema.safeParse({
        guestName: "Suman",
        contactNumber: "12345",
        checkInDate: "10-08-2026",
        checkOutDate: "2026-08-12",
        guestsCount: 0,
      }).success
    ).toBe(false);
  });
});

describe("validators — dining areas & table reservations", () => {
  it("validates all DiningAreaType enums and table reservation inputs", () => {
    const area = diningAreaCreateSchema.parse({
      name: "Cottage Dining",
      areaType: "COTTAGE_DINING",
      description: "Private semi-open cottages ideal for families and small gatherings.",
      capacity: null,
    });
    expect(area.capacity).toBeNull();

    const res = tableReservationCreateSchema.parse({
      guestName: "Ananya Roy",
      contactNumber: "9876543210",
      preferredDate: "2026-08-15",
      preferredTime: "19:30",
      guestsCount: 6,
    });
    expect(res.diningAreaId).toBeNull();
  });
});

describe("validators — testimonials, contact, gallery & promotions", () => {
  it("validates testimonial ratings (1-5 or null) and moderation schema", () => {
    expect(
      testimonialCreateSchema.safeParse({
        guestName: "Debu",
        rating: 6,
        comment: "Wonderful biryani and garden ambiance.",
      }).success
    ).toBe(false);

    expect(
      testimonialCreateSchema.safeParse({
        guestName: "Debu",
        rating: 0,
        comment: "Wonderful biryani and garden ambiance.",
      }).success
    ).toBe(false);

    const ok = testimonialCreateSchema.parse({
      guestName: "Debu",
      rating: null,
      comment: "Wonderful biryani and peaceful garden ambiance.",
    });
    expect(ok.rating).toBeNull();

    expect(
      testimonialModerateSchema.parse({ status: "APPROVED", isFeatured: true }).status
    ).toBe("APPROVED");
  });

  it("requires at least contactNumber or email on contactCreateSchema", () => {
    expect(
      contactCreateSchema.safeParse({
        senderName: "Koushik",
        message: "Looking to host a family dinner for 15 guests.",
      }).success
    ).toBe(false);

    expect(
      contactCreateSchema.safeParse({
        senderName: "Koushik",
        email: "koushik@example.com",
        message: "Looking to host a family dinner for 15 guests.",
      }).success
    ).toBe(true);
  });

  it("blocks unsafe URLs in gallery and promotion schemas", () => {
    expect(
      galleryCreateSchema.safeParse({
        title: "Garden View",
        altText: "Lush green garden at Relax",
        category: "GARDEN",
        imageUrl: "data:text/html,<script>alert(1)</script>",
      }).success
    ).toBe(false);

    expect(
      promotionCreateSchema.safeParse({
        title: "Weekend Family Dining",
        description: "Enjoy Cottage Dining and Garden Lawn reservations.",
        ctaHref: "javascript:void(0)",
      }).success
    ).toBe(false);
  });
});

describe("validators — settings & admin users", () => {
  it("exposes exact STAFF_EDITABLE_SETTING_KEYS and validates settingsPatchSchema", () => {
    expect(STAFF_EDITABLE_SETTING_KEYS).toEqual([
      "homepage.sections",
      "bar_social.content",
      "images.slots",
    ]);

    expect(settingsPatchSchema.safeParse({}).success).toBe(false);

    expect(
      settingsPatchSchema.safeParse({
        businessInfo: {
          googleMapsUrl: "javascript:alert(1)",
        },
      }).success
    ).toBe(false);

    expect(
      settingsPatchSchema.safeParse({
        businessInfo: {
          latitude: 95,
        },
      }).success
    ).toBe(false);

    const valid = settingsPatchSchema.parse({
      businessInfo: {
        phonePrimary: "+91 98765 43210",
        googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia",
      },
      websiteSettings: [
        {
          key: "homepage.sections",
          valueJson: { heroTitle: "Relax" },
        },
      ],
    });
    expect(valid.businessInfo?.phonePrimary).toBe("+919876543210");
  });

  it("validates admin login, create, and update schemas", () => {
    const login = adminLoginSchema.parse({
      email: "  ADMIN@RelaxTehatta.Local ",
      password: "secret",
    });
    expect(login.email).toBe("admin@relaxtehatta.local");

    expect(
      adminUserCreateSchema.safeParse({
        name: "Staff One",
        email: "staff@relax.local",
        password: "short",
      }).success
    ).toBe(false);

    const created = adminUserCreateSchema.parse({
      name: "Staff One",
      email: "staff@relax.local",
      password: "StrongPassword123",
    });
    expect(created.role).toBe("STAFF");
    expect(created.isActive).toBe(true);

    expect(
      adminUserUpdateSchema.safeParse({
        password: "123",
      }).success
    ).toBe(false);
  });
});
