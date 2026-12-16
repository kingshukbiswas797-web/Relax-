"use server";

import crypto from "node:crypto";
import type { Prisma, SettingCategory } from "@prisma/client";
import { Prisma as PrismaNamespace } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { ZodError } from "zod";
import type {
  ActionFieldErrors,
  ActionResult,
  AdminBookingEnquiryRow,
  AdminBusinessInfo,
  AdminContactMessageRow,
  AdminDashboardSnapshot,
  AdminDiningAreaRow,
  AdminGalleryImageRow,
  AdminMenuCategoryRow,
  AdminMenuItemRow,
  AdminPromotionRow,
  AdminRoomAvailabilityRow,
  AdminRoomRow,
  AdminSessionUser,
  AdminSettingsSnapshot,
  AdminTableReservationRow,
  AdminTestimonialRow,
  AdminUserRow,
  OperationalFlagsConfig,
  OrderingConfig,
  UploadedMediaPayload,
} from "@/components/admin/AdminTypes";
import {
  DEFAULT_BAR_SOCIAL_CONFIG,
  DEFAULT_HERO_CONTENT,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PUBLIC_BUSINESS_INFO,
  DEFAULT_SEO_GLOBAL,
} from "@/components/sections/public-data";
import type {
  BarSocialConfig,
  HeroContentConfig,
  HomepageSectionsConfig,
  ImageSlotOverridesMap,
  OpeningHourEntry,
  SeoGlobalConfig,
} from "@/components/sections/public-types";
import { AppError } from "@/lib/api-response";
import {
  authenticateAdminCredentials,
  getSessionCookieOptions,
  hashPassword,
  requireServerActionAuth,
  SESSION_COOKIE_NAME,
  type AuthenticatedAdmin,
} from "@/lib/auth";
import { formatDateOnlyUTC, parseDateOnlyUTC } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { getRateLimitConfig } from "@/lib/env";
import { logger } from "@/lib/logger";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { slugify } from "@/lib/sanitize";
import { deleteLocalUploadIfExists, storeUploadedFile } from "@/lib/storage";
import {
  adminLoginSchema,
  createAdminUserSchema,
  createDiningAreaSchema,
  createGalleryImageSchema,
  createMenuCategorySchema,
  createMenuItemSchema,
  createPromotionSchema,
  createRoomSchema,
  isAdminOnlySettingKey,
  isAllowedWebsiteSettingKey,
  moderateTestimonialSchema,
  parseWebsiteSettingValue,
  patchSettingsPayloadSchema,
  updateAdminUserSchema,
  updateContactMessageSchema,
  updateDiningAreaSchema,
  updateGalleryImageSchema,
  updateMenuCategorySchema,
  updateMenuItemSchema,
  updatePromotionSchema,
  updateRoomEnquirySchema,
  updateRoomSchema,
  updateTableReservationSchema,
  upsertRoomAvailabilitySchema,
  type WebsiteSettingKey,
} from "@/lib/validators";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SETTING_METADATA: Record<
  WebsiteSettingKey,
  {
    category: SettingCategory;
    isPublic: boolean;
    adminOnly: boolean;
    description: string;
  }
> = {
  hero_content: {
    category: "HERO",
    isPublic: true,
    adminOnly: false,
    description: "Homepage hero headline, subheadline, and primary call-to-action labels.",
  },
  homepage_sections: {
    category: "HOMEPAGE",
    isPublic: true,
    adminOnly: false,
    description: "Editorial headings and visibility controls for homepage sections.",
  },
  bar_social_config: {
    category: "BAR_SOCIAL",
    isPublic: true,
    adminOnly: false,
    description: "CMS copy for the Bar & Social Space section.",
  },
  image_slots: {
    category: "IMAGE_SLOTS",
    isPublic: true,
    adminOnly: false,
    description: "Centralized CMS image slot overrides for placeholders and uploaded photography.",
  },
  seo_global: {
    category: "SEO",
    isPublic: true,
    adminOnly: true,
    description: "Global SEO defaults (Admin-only editable).",
  },
  ordering_config: {
    category: "ORDERING",
    isPublic: false,
    adminOnly: true,
    description: "Future online ordering and payment hooks (Admin-only).",
  },
  operational_flags: {
    category: "OPERATIONS",
    isPublic: false,
    adminOnly: true,
    description: "Operational enquiry workflow guardrails (Admin-only).",
  },
};

function okResult<T>(data: T, message?: string): ActionResult<T> {
  return message ? { ok: true, data, message } : { ok: true, data };
}

function handleActionError<T>(error: unknown, context: string): ActionResult<T> {
  if (error instanceof AppError) {
    return {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
      },
    };
  }

  if (error instanceof ZodError) {
    const fieldErrors: ActionFieldErrors = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_root";
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: error.issues[0]?.message || "Please check the highlighted fields.",
        fieldErrors,
      },
    };
  }

  if (error instanceof PrismaNamespace.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return {
        ok: false,
        error: {
          code: "CONFLICT",
          message: "A record with this unique value (such as slug or email) already exists.",
        },
      };
    }
    if (error.code === "P2025") {
      return {
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: "The requested record was not found.",
        },
      };
    }
    if (error.code === "P2003") {
      return {
        ok: false,
        error: {
          code: "CONFLICT",
          message: "Cannot complete this action because related records depend on it.",
        },
      };
    }
  }

  logger.error(`Admin server action error in ${context}`, { error });
  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred. Please try again.",
    },
  };
}

function revalidatePublicAndAdminPaths(paths: string[] = []) {
  revalidatePath("/admin");
  for (const p of paths) {
    revalidatePath(p);
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parseOpeningHoursJson(raw: unknown): OpeningHourEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: OpeningHourEntry[] = [];
  for (const item of raw) {
    const rec = asRecord(item);
    if (!rec) continue;
    const label = typeof rec.label === "string" ? rec.label.trim() : "";
    const hours = typeof rec.hours === "string" ? rec.hours.trim() : "";
    const isClosed = Boolean(rec.isClosed);
    if (label && hours) {
      entries.push({ label, hours, isClosed });
    }
  }
  return entries;
}

function enumerateInclusiveDates(startIso: string, endIso: string): string[] {
  const startMs = parseDateOnlyUTC(startIso).getTime();
  const endMs = parseDateOnlyUTC(endIso).getTime();
  if (endMs < startMs) {
    throw new AppError(400, "INVALID_DATE", "End date must be on or after start date.");
  }
  const dayCount = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  if (dayCount > 90) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Availability updates are limited to 90 days per request."
    );
  }
  const dates: string[] = [];
  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    dates.push(new Date(ms).toISOString().slice(0, 10));
  }
  return dates;
}

async function resolveUniqueCategorySlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `category-${Date.now()}`;
  const existing = await prisma.menuCategory.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  return existing ? `${base}-${crypto.randomBytes(2).toString("hex")}` : base;
}

async function resolveUniqueMenuItemSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `dish-${Date.now()}`;
  const existing = await prisma.menuItem.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  return existing ? `${base}-${crypto.randomBytes(2).toString("hex")}` : base;
}

async function resolveUniqueDiningAreaSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `dining-area-${Date.now()}`;
  const existing = await prisma.diningArea.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  return existing ? `${base}-${crypto.randomBytes(2).toString("hex")}` : base;
}

async function resolveUniqueRoomSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `room-${Date.now()}`;
  const existing = await prisma.room.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  return existing ? `${base}-${crypto.randomBytes(2).toString("hex")}` : base;
}

async function resolveUniquePromotionSlug(title: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(title) || `promo-${Date.now()}`;
  const existing = await prisma.promotion.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  return existing ? `${base}-${crypto.randomBytes(2).toString("hex")}` : base;
}

async function buildAdminSnapshot(admin: AuthenticatedAdmin): Promise<AdminDashboardSnapshot> {
  const isAdmin = admin.role === "ADMIN";

  const [
    categories,
    menuItems,
    diningAreas,
    rooms,
    bookingEnquiries,
    tableReservations,
    contactMessages,
    galleryImages,
    testimonials,
    promotions,
    businessInfoRow,
    socialLinks,
    websiteSettingsRows,
    adminUsersRows,
  ] = await Promise.all([
    prisma.menuCategory.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { items: true } } },
    }),
    prisma.menuItem.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: { category: { select: { name: true } } },
    }),
    prisma.diningArea.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.room.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        availability: {
          orderBy: { date: "asc" },
          take: 120,
        },
      },
    }),
    prisma.bookingEnquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        room: { select: { name: true } },
        handledBy: { select: { name: true } },
      },
    }),
    prisma.tableReservationEnquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        diningArea: { select: { name: true } },
        handledBy: { select: { name: true } },
      },
    }),
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        handledBy: { select: { name: true } },
      },
    }),
    prisma.galleryImage.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: { uploadedBy: { select: { name: true } } },
    }),
    prisma.testimonial.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { moderatedBy: { select: { name: true } } },
    }),
    prisma.promotion.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.businessInformation.findUnique({
      where: { singletonKey: "default" },
    }),
    prisma.socialLink.findMany({
      orderBy: [{ displayOrder: "asc" }, { label: "asc" }],
    }),
    prisma.websiteSettings.findMany({
      where: isAdmin ? undefined : { adminOnly: false },
      orderBy: { key: "asc" },
    }),
    isAdmin
      ? prisma.adminUser.findMany({
          orderBy: [{ role: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const mappedCategories: AdminMenuCategoryRow[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    imageAlt: c.imageAlt,
    slotKey: c.slotKey,
    displayOrder: c.displayOrder,
    isActive: c.isActive,
    isFeatured: c.isFeatured,
    seoTitle: c.seoTitle,
    seoDescription: c.seoDescription,
    itemCount: c._count.items,
    updatedAt: c.updatedAt.toISOString(),
  }));

  const mappedItems: AdminMenuItemRow[] = menuItems.map((m) => ({
    id: m.id,
    categoryId: m.categoryId,
    categoryName: m.category.name,
    name: m.name,
    slug: m.slug,
    description: m.description,
    priceInPaise: m.priceInPaise,
    currency: m.currency,
    priceDisplayLabel: m.priceDisplayLabel,
    dietaryType: m.dietaryType,
    specialTags: m.specialTags,
    spiceLevel: m.spiceLevel,
    isFeatured: m.isFeatured,
    isRecommended: m.isRecommended,
    isAvailable: m.isAvailable,
    isOrderable: m.isOrderable,
    prepTimeMinutes: m.prepTimeMinutes,
    taxRateBps: m.taxRateBps,
    imageUrl: m.imageUrl,
    imageAlt: m.imageAlt,
    slotKey: m.slotKey,
    displayOrder: m.displayOrder,
    seoTitle: m.seoTitle,
    seoDescription: m.seoDescription,
    updatedAt: m.updatedAt.toISOString(),
  }));

  const mappedAreas: AdminDiningAreaRow[] = diningAreas.map((a) => ({
    id: a.id,
    name: a.name,
    slug: a.slug,
    areaType: a.areaType,
    shortTagline: a.shortTagline,
    description: a.description,
    highlights: a.highlights,
    capacity: a.capacity,
    minPartySize: a.minPartySize,
    maxPartySize: a.maxPartySize,
    isAirConditioned: a.isAirConditioned,
    isReservable: a.isReservable,
    isFeatured: a.isFeatured,
    isActive: a.isActive,
    imageUrl: a.imageUrl,
    imageAlt: a.imageAlt,
    slotKey: a.slotKey,
    displayOrder: a.displayOrder,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
    updatedAt: a.updatedAt.toISOString(),
  }));

  const mappedRooms: AdminRoomRow[] = rooms.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    roomType: r.roomType,
    shortDescription: r.shortDescription,
    description: r.description,
    amenities: r.amenities,
    bedConfiguration: r.bedConfiguration,
    totalUnits: r.totalUnits,
    maxAdults: r.maxAdults,
    maxChildren: r.maxChildren,
    maxOccupancy: r.maxOccupancy,
    pricePerNightInPaise: r.pricePerNightInPaise,
    currency: r.currency,
    isAirConditioned: r.isAirConditioned,
    isBookableOnline: r.isBookableOnline,
    isFeatured: r.isFeatured,
    isActive: r.isActive,
    imageUrl: r.imageUrl,
    imageAlt: r.imageAlt,
    slotKey: r.slotKey,
    displayOrder: r.displayOrder,
    seoTitle: r.seoTitle,
    seoDescription: r.seoDescription,
    updatedAt: r.updatedAt.toISOString(),
    availability: r.availability.map((av) => ({
      id: av.id,
      roomId: av.roomId,
      date: formatDateOnlyUTC(av.date),
      status: av.status,
      availableUnits: av.availableUnits,
      overridePriceInPaise: av.overridePriceInPaise,
      notes: av.notes,
    })),
  }));

  const mappedBookings: AdminBookingEnquiryRow[] = bookingEnquiries.map((b) => ({
    id: b.id,
    enquiryReference: b.enquiryReference,
    roomId: b.roomId,
    roomName: b.room?.name ?? null,
    guestName: b.guestName,
    guestEmail: b.guestEmail,
    guestPhone: b.guestPhone,
    checkInDate: formatDateOnlyUTC(b.checkInDate),
    checkOutDate: formatDateOnlyUTC(b.checkOutDate),
    adultsCount: b.adultsCount,
    childrenCount: b.childrenCount,
    roomsRequested: b.roomsRequested,
    specialRequests: b.specialRequests,
    estimatedTotalInPaise: b.estimatedTotalInPaise,
    currency: b.currency,
    status: b.status,
    internalNotes: b.internalNotes,
    handledByName: b.handledBy?.name ?? null,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  }));

  const mappedReservations: AdminTableReservationRow[] = tableReservations.map((t) => ({
    id: t.id,
    enquiryReference: t.enquiryReference,
    diningAreaId: t.diningAreaId,
    diningAreaName: t.diningArea?.name ?? null,
    guestName: t.guestName,
    guestEmail: t.guestEmail,
    guestPhone: t.guestPhone,
    reservationDate: formatDateOnlyUTC(t.reservationDate),
    preferredTimeSlot: t.preferredTimeSlot,
    partySize: t.partySize,
    occasion: t.occasion,
    specialRequests: t.specialRequests,
    status: t.status,
    internalNotes: t.internalNotes,
    handledByName: t.handledBy?.name ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  const mappedContacts: AdminContactMessageRow[] = contactMessages.map((c) => ({
    id: c.id,
    senderName: c.senderName,
    senderEmail: c.senderEmail,
    senderPhone: c.senderPhone,
    subject: c.subject,
    message: c.message,
    enquiryTopic: c.enquiryTopic,
    status: c.status,
    internalNotes: c.internalNotes,
    handledByName: c.handledBy?.name ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  const mappedGallery: AdminGalleryImageRow[] = galleryImages.map((g) => ({
    id: g.id,
    title: g.title,
    caption: g.caption,
    altText: g.altText,
    category: g.category,
    slotKey: g.slotKey,
    imageUrl: g.imageUrl,
    storageProvider: g.storageProvider,
    storageKey: g.storageKey,
    aspectRatio: g.aspectRatio,
    width: g.width,
    height: g.height,
    isFeatured: g.isFeatured,
    isPublished: g.isPublished,
    displayOrder: g.displayOrder,
    uploadedByName: g.uploadedBy?.name ?? null,
    updatedAt: g.updatedAt.toISOString(),
  }));

  const mappedTestimonials: AdminTestimonialRow[] = testimonials.map((r) => ({
    id: r.id,
    guestName: r.guestName,
    guestLocation: r.guestLocation,
    visitContext: r.visitContext,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    status: r.status,
    isFeatured: r.isFeatured,
    moderationNotes: r.moderationNotes,
    moderatedByName: r.moderatedBy?.name ?? null,
    moderatedAt: r.moderatedAt ? r.moderatedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  const mappedPromotions: AdminPromotionRow[] = promotions.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    badgeText: p.badgeText,
    summary: p.summary,
    description: p.description,
    promoType: p.promoType,
    promoCode: p.promoCode,
    discountLabel: p.discountLabel,
    imageUrl: p.imageUrl,
    imageAlt: p.imageAlt,
    startsAt: p.startsAt ? p.startsAt.toISOString() : null,
    endsAt: p.endsAt ? p.endsAt.toISOString() : null,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    displayOrder: p.displayOrder,
    updatedAt: p.updatedAt.toISOString(),
  }));

  const settingsMap = new Map(websiteSettingsRows.map((s) => [s.key, s]));

  const heroRaw = asRecord(settingsMap.get("hero_content")?.value);
  const heroContent: HeroContentConfig = {
    eyebrow:
      typeof heroRaw?.eyebrow === "string" ? heroRaw.eyebrow : DEFAULT_HERO_CONTENT.eyebrow,
    headline:
      typeof heroRaw?.headline === "string" ? heroRaw.headline : DEFAULT_HERO_CONTENT.headline,
    subheadline:
      typeof heroRaw?.subheadline === "string"
        ? heroRaw.subheadline
        : DEFAULT_HERO_CONTENT.subheadline,
    primaryCtaLabel:
      typeof heroRaw?.primaryCtaLabel === "string"
        ? heroRaw.primaryCtaLabel
        : DEFAULT_HERO_CONTENT.primaryCtaLabel,
    primaryCtaHref:
      typeof heroRaw?.primaryCtaHref === "string"
        ? heroRaw.primaryCtaHref
        : DEFAULT_HERO_CONTENT.primaryCtaHref,
    secondaryCtaLabel:
      typeof heroRaw?.secondaryCtaLabel === "string"
        ? heroRaw.secondaryCtaLabel
        : DEFAULT_HERO_CONTENT.secondaryCtaLabel,
    secondaryCtaHref:
      typeof heroRaw?.secondaryCtaHref === "string"
        ? heroRaw.secondaryCtaHref
        : DEFAULT_HERO_CONTENT.secondaryCtaHref,
  };

  const hpRaw = asRecord(settingsMap.get("homepage_sections")?.value);
  const homepageSections: HomepageSectionsConfig = {
    biryaniSpotlightTitle:
      typeof hpRaw?.biryaniSpotlightTitle === "string"
        ? hpRaw.biryaniSpotlightTitle
        : DEFAULT_HOMEPAGE_SECTIONS.biryaniSpotlightTitle,
    biryaniSpotlightSubtitle:
      typeof hpRaw?.biryaniSpotlightSubtitle === "string"
        ? hpRaw.biryaniSpotlightSubtitle
        : DEFAULT_HOMEPAGE_SECTIONS.biryaniSpotlightSubtitle,
    diningSectionTitle:
      typeof hpRaw?.diningSectionTitle === "string"
        ? hpRaw.diningSectionTitle
        : DEFAULT_HOMEPAGE_SECTIONS.diningSectionTitle,
    diningSectionSubtitle:
      typeof hpRaw?.diningSectionSubtitle === "string"
        ? hpRaw.diningSectionSubtitle
        : DEFAULT_HOMEPAGE_SECTIONS.diningSectionSubtitle,
    roomsSectionTitle:
      typeof hpRaw?.roomsSectionTitle === "string"
        ? hpRaw.roomsSectionTitle
        : DEFAULT_HOMEPAGE_SECTIONS.roomsSectionTitle,
    roomsSectionSubtitle:
      typeof hpRaw?.roomsSectionSubtitle === "string"
        ? hpRaw.roomsSectionSubtitle
        : DEFAULT_HOMEPAGE_SECTIONS.roomsSectionSubtitle,
    showPromotionsStrip:
      typeof hpRaw?.showPromotionsStrip === "boolean"
        ? hpRaw.showPromotionsStrip
        : DEFAULT_HOMEPAGE_SECTIONS.showPromotionsStrip,
    showReviewsSection:
      typeof hpRaw?.showReviewsSection === "boolean"
        ? hpRaw.showReviewsSection
        : DEFAULT_HOMEPAGE_SECTIONS.showReviewsSection,
  };

  const barRaw = asRecord(settingsMap.get("bar_social_config")?.value);
  const barSocialConfig: BarSocialConfig = {
    headline:
      typeof barRaw?.headline === "string" ? barRaw.headline : DEFAULT_BAR_SOCIAL_CONFIG.headline,
    subheading:
      typeof barRaw?.subheading === "string"
        ? barRaw.subheading
        : DEFAULT_BAR_SOCIAL_CONFIG.subheading,
    overview:
      typeof barRaw?.overview === "string" ? barRaw.overview : DEFAULT_BAR_SOCIAL_CONFIG.overview,
    highlights: Array.isArray(barRaw?.highlights)
      ? barRaw.highlights.filter((h): h is string => typeof h === "string")
      : DEFAULT_BAR_SOCIAL_CONFIG.highlights,
    note: typeof barRaw?.note === "string" ? barRaw.note : DEFAULT_BAR_SOCIAL_CONFIG.note,
  };

  const slotsRaw = asRecord(settingsMap.get("image_slots")?.value);
  const imageSlotOverrides: ImageSlotOverridesMap = {};
  if (slotsRaw) {
    for (const [k, v] of Object.entries(slotsRaw)) {
      const rec = asRecord(v);
      if (rec) {
        imageSlotOverrides[k] = {
          url: typeof rec.url === "string" ? rec.url : null,
          alt: typeof rec.alt === "string" ? rec.alt : null,
        };
      }
    }
  }

  let seoGlobal: SeoGlobalConfig | null = null;
  let orderingConfig: OrderingConfig | null = null;
  let operationalFlags: OperationalFlagsConfig | null = null;

  if (isAdmin) {
    const seoRaw = asRecord(settingsMap.get("seo_global")?.value);
    seoGlobal = {
      siteTitle:
        typeof seoRaw?.siteTitle === "string" ? seoRaw.siteTitle : DEFAULT_SEO_GLOBAL.siteTitle,
      titleTemplate:
        typeof seoRaw?.titleTemplate === "string"
          ? seoRaw.titleTemplate
          : DEFAULT_SEO_GLOBAL.titleTemplate,
      defaultDescription:
        typeof seoRaw?.defaultDescription === "string"
          ? seoRaw.defaultDescription
          : DEFAULT_SEO_GLOBAL.defaultDescription,
    };

    const ordRaw = asRecord(settingsMap.get("ordering_config")?.value);
    orderingConfig = {
      onlineOrderingEnabled: Boolean(ordRaw?.onlineOrderingEnabled),
      onlinePaymentsEnabled: Boolean(ordRaw?.onlinePaymentsEnabled),
      currency: typeof ordRaw?.currency === "string" ? ordRaw.currency : "INR",
    };

    const opsRaw = asRecord(settingsMap.get("operational_flags")?.value);
    operationalFlags = {
      enquiriesRequireManualConfirmation:
        typeof opsRaw?.enquiriesRequireManualConfirmation === "boolean"
          ? opsRaw.enquiriesRequireManualConfirmation
          : true,
      allowOnlineTableConfirmation: Boolean(opsRaw?.allowOnlineTableConfirmation),
      allowOnlineRoomConfirmation: Boolean(opsRaw?.allowOnlineRoomConfirmation),
    };
  }

  const businessInfo: AdminBusinessInfo = businessInfoRow
    ? {
        businessName: businessInfoRow.businessName,
        tagline: businessInfoRow.tagline,
        shortIntro: businessInfoRow.shortIntro,
        aboutStory: businessInfoRow.aboutStory,
        addressLine: businessInfoRow.addressLine,
        locality: businessInfoRow.locality,
        district: businessInfoRow.district,
        state: businessInfoRow.state,
        country: businessInfoRow.country,
        postalCode: businessInfoRow.postalCode,
        primaryPhone: businessInfoRow.primaryPhone,
        secondaryPhone: businessInfoRow.secondaryPhone,
        whatsappNumber: businessInfoRow.whatsappNumber,
        publicEmail: businessInfoRow.publicEmail,
        googleMapsUrl: businessInfoRow.googleMapsUrl,
        googleMapsEmbedUrl: businessInfoRow.googleMapsEmbedUrl,
        latitude: businessInfoRow.latitude,
        longitude: businessInfoRow.longitude,
        openingHours: parseOpeningHoursJson(businessInfoRow.openingHours),
        barSocialSummary: businessInfoRow.barSocialSummary,
        barSocialDisclaimer: businessInfoRow.barSocialDisclaimer,
        checkInTime: businessInfoRow.checkInTime,
        checkOutTime: businessInfoRow.checkOutTime,
      }
    : {
        ...DEFAULT_PUBLIC_BUSINESS_INFO,
      };

  const settings: AdminSettingsSnapshot = {
    businessInfo,
    socialLinks: socialLinks.map((s) => ({
      id: s.id,
      platform: s.platform,
      label: s.label,
      url: s.url,
      handle: s.handle,
      isActive: s.isActive,
      displayOrder: s.displayOrder,
    })),
    heroContent,
    homepageSections,
    barSocialConfig,
    imageSlotOverrides,
    seoGlobal,
    orderingConfig,
    operationalFlags,
    rawSettingsMeta: websiteSettingsRows.map((row) => ({
      id: row.id,
      key: row.key,
      category: row.category,
      description: row.description,
      isPublic: row.isPublic,
      adminOnly: row.adminOnly,
      updatedAt: row.updatedAt.toISOString(),
    })),
  };

  const metrics = {
    categoriesCount: categories.length,
    menuItemsCount: menuItems.length,
    diningAreasCount: diningAreas.length,
    roomsCount: rooms.length,
    galleryImagesCount: galleryImages.length,
    activePromotionsCount: promotions.filter((p) => p.isActive).length,
    pendingRoomEnquiries: bookingEnquiries.filter((e) => e.status === "PENDING").length,
    pendingTableReservations: tableReservations.filter((r) => r.status === "PENDING").length,
    pendingTestimonials: testimonials.filter((t) => t.status === "PENDING").length,
    pendingContactMessages: contactMessages.filter((c) => c.status === "PENDING").length,
    totalRoomEnquiries: bookingEnquiries.length,
    totalTableReservations: tableReservations.length,
    totalApprovedTestimonials: testimonials.filter((t) => t.status === "APPROVED").length,
  };

  return {
    currentUser: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    metrics,
    categories: mappedCategories,
    menuItems: mappedItems,
    diningAreas: mappedAreas,
    rooms: mappedRooms,
    bookingEnquiries: mappedBookings,
    tableReservations: mappedReservations,
    contactMessages: mappedContacts,
    galleryImages: mappedGallery,
    testimonials: mappedTestimonials,
    promotions: mappedPromotions,
    settings,
    adminUsers: adminUsersRows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    })),
  };
}

// ============================================================================
// Auth & Snapshot Actions
// ============================================================================

export async function loginAdminAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<AdminSessionUser>> {
  try {
    const hdrs = await headers();
    const clientIp = getClientIp(hdrs);
    const { loginMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("admin_login", clientIp, loginMax, windowMs);
    if (!rl.allowed) {
      throw new AppError(
        429,
        "RATE_LIMITED",
        `Too many login attempts. Please wait ${rl.retryAfterSeconds} seconds and try again.`
      );
    }

    const parsed = adminLoginSchema.parse(input);
    const { admin, token } = await authenticateAdminCredentials(parsed.email, parsed.password);

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return okResult(
      {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
      "Signed in successfully."
    );
  } catch (error) {
    return handleActionError(error, "loginAdminAction");
  }
}

export async function logoutAdminAction(): Promise<ActionResult<{ loggedOut: true }>> {
  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
    return okResult({ loggedOut: true }, "Signed out.");
  } catch (error) {
    return handleActionError(error, "logoutAdminAction");
  }
}

export async function getAdminDashboardSnapshotAction(): Promise<
  ActionResult<AdminDashboardSnapshot>
> {
  try {
    const admin = await requireServerActionAuth();
    const snapshot = await buildAdminSnapshot(admin);
    return okResult(snapshot);
  } catch (error) {
    return handleActionError(error, "getAdminDashboardSnapshotAction");
  }
}

// ============================================================================
// Upload Action (FormData)
// ============================================================================

export async function uploadAdminImageAction(
  formData: FormData
): Promise<ActionResult<UploadedMediaPayload>> {
  try {
    await requireServerActionAuth();

    if (!(formData instanceof FormData)) {
      throw new AppError(400, "VALIDATION_ERROR", "Upload payload must be FormData.");
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      throw new AppError(400, "VALIDATION_ERROR", "Please select a valid image file to upload.");
    }

    const stored = await storeUploadedFile(fileEntry);
    return okResult(stored, "Image uploaded.");
  } catch (error) {
    return handleActionError(error, "uploadAdminImageAction");
  }
}

// ============================================================================
// Enquiries Management Actions
// ============================================================================

export async function updateRoomEnquiryAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminBookingEnquiryRow>> {
  try {
    const admin = await requireServerActionAuth();
    const parsed = updateRoomEnquirySchema.parse(input);

    const existing = await prisma.bookingEnquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Room booking enquiry was not found.");
    }

    const updated = await prisma.bookingEnquiry.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.internalNotes !== undefined ? { internalNotes: parsed.internalNotes } : {}),
        handledById: admin.id,
      },
      include: {
        room: { select: { name: true } },
        handledBy: { select: { name: true } },
      },
    });

    revalidatePublicAndAdminPaths();
    return okResult(
      {
        id: updated.id,
        enquiryReference: updated.enquiryReference,
        roomId: updated.roomId,
        roomName: updated.room?.name ?? null,
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        guestPhone: updated.guestPhone,
        checkInDate: formatDateOnlyUTC(updated.checkInDate),
        checkOutDate: formatDateOnlyUTC(updated.checkOutDate),
        adultsCount: updated.adultsCount,
        childrenCount: updated.childrenCount,
        roomsRequested: updated.roomsRequested,
        specialRequests: updated.specialRequests,
        estimatedTotalInPaise: updated.estimatedTotalInPaise,
        currency: updated.currency,
        status: updated.status,
        internalNotes: updated.internalNotes,
        handledByName: updated.handledBy?.name ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Room enquiry updated."
    );
  } catch (error) {
    return handleActionError(error, "updateRoomEnquiryAction");
  }
}

export async function deleteRoomEnquiryAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.bookingEnquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Room booking enquiry was not found.");
    }

    await prisma.bookingEnquiry.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths();
    return okResult({ id: existing.id }, "Room enquiry deleted.");
  } catch (error) {
    return handleActionError(error, "deleteRoomEnquiryAction");
  }
}

export async function updateTableReservationAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminTableReservationRow>> {
  try {
    const admin = await requireServerActionAuth();
    const parsed = updateTableReservationSchema.parse(input);

    const existing = await prisma.tableReservationEnquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Table reservation enquiry was not found.");
    }

    const updated = await prisma.tableReservationEnquiry.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.internalNotes !== undefined ? { internalNotes: parsed.internalNotes } : {}),
        handledById: admin.id,
      },
      include: {
        diningArea: { select: { name: true } },
        handledBy: { select: { name: true } },
      },
    });

    revalidatePublicAndAdminPaths();
    return okResult(
      {
        id: updated.id,
        enquiryReference: updated.enquiryReference,
        diningAreaId: updated.diningAreaId,
        diningAreaName: updated.diningArea?.name ?? null,
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        guestPhone: updated.guestPhone,
        reservationDate: formatDateOnlyUTC(updated.reservationDate),
        preferredTimeSlot: updated.preferredTimeSlot,
        partySize: updated.partySize,
        occasion: updated.occasion,
        specialRequests: updated.specialRequests,
        status: updated.status,
        internalNotes: updated.internalNotes,
        handledByName: updated.handledBy?.name ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Table reservation enquiry updated."
    );
  } catch (error) {
    return handleActionError(error, "updateTableReservationAction");
  }
}

export async function deleteTableReservationAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.tableReservationEnquiry.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Table reservation enquiry was not found.");
    }

    await prisma.tableReservationEnquiry.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths();
    return okResult({ id: existing.id }, "Table reservation enquiry deleted.");
  } catch (error) {
    return handleActionError(error, "deleteTableReservationAction");
  }
}

export async function updateContactMessageAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminContactMessageRow>> {
  try {
    const admin = await requireServerActionAuth();
    const parsed = updateContactMessageSchema.parse(input);

    const existing = await prisma.contactMessage.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Contact message was not found.");
    }

    const updated = await prisma.contactMessage.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.internalNotes !== undefined ? { internalNotes: parsed.internalNotes } : {}),
        handledById: admin.id,
      },
      include: {
        handledBy: { select: { name: true } },
      },
    });

    revalidatePublicAndAdminPaths();
    return okResult(
      {
        id: updated.id,
        senderName: updated.senderName,
        senderEmail: updated.senderEmail,
        senderPhone: updated.senderPhone,
        subject: updated.subject,
        message: updated.message,
        enquiryTopic: updated.enquiryTopic,
        status: updated.status,
        internalNotes: updated.internalNotes,
        handledByName: updated.handledBy?.name ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Contact message updated."
    );
  } catch (error) {
    return handleActionError(error, "updateContactMessageAction");
  }
}

export async function deleteContactMessageAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.contactMessage.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Contact message was not found.");
    }

    await prisma.contactMessage.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths();
    return okResult({ id: existing.id }, "Contact message deleted.");
  } catch (error) {
    return handleActionError(error, "deleteContactMessageAction");
  }
}

// ============================================================================
// Menu Categories & Items Actions
// ============================================================================

export async function createMenuCategoryAction(
  input: unknown
): Promise<ActionResult<AdminMenuCategoryRow>> {
  try {
    await requireServerActionAuth();
    const parsed = createMenuCategorySchema.parse(input);
    const slug = await resolveUniqueCategorySlug(parsed.name, parsed.slug);

    const created = await prisma.menuCategory.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
      include: { _count: { select: { items: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/menu", "/about"]);
    return okResult(
      {
        id: created.id,
        name: created.name,
        slug: created.slug,
        description: created.description,
        imageUrl: created.imageUrl,
        imageAlt: created.imageAlt,
        slotKey: created.slotKey,
        displayOrder: created.displayOrder,
        isActive: created.isActive,
        isFeatured: created.isFeatured,
        seoTitle: created.seoTitle,
        seoDescription: created.seoDescription,
        itemCount: created._count.items,
        updatedAt: created.updatedAt.toISOString(),
      },
      "Menu category created."
    );
  } catch (error) {
    return handleActionError(error, "createMenuCategoryAction");
  }
}

export async function updateMenuCategoryAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminMenuCategoryRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updateMenuCategorySchema.parse(input);

    const existing = await prisma.menuCategory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Menu category was not found.");
    }

    const updated = await prisma.menuCategory.update({
      where: { id: existing.id },
      data: parsed,
      include: { _count: { select: { items: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/menu", "/about"]);
    return okResult(
      {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
        description: updated.description,
        imageUrl: updated.imageUrl,
        imageAlt: updated.imageAlt,
        slotKey: updated.slotKey,
        displayOrder: updated.displayOrder,
        isActive: updated.isActive,
        isFeatured: updated.isFeatured,
        seoTitle: updated.seoTitle,
        seoDescription: updated.seoDescription,
        itemCount: updated._count.items,
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Menu category updated."
    );
  } catch (error) {
    return handleActionError(error, "updateMenuCategoryAction");
  }
}

export async function deleteMenuCategoryAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.menuCategory.findUnique({
      where: { id },
      select: { id: true, _count: { select: { items: true } } },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Menu category was not found.");
    }
    if (existing._count.items > 0) {
      throw new AppError(
        409,
        "CONFLICT",
        "Cannot delete a category that still contains menu items. Reassign or remove its items first."
      );
    }

    await prisma.menuCategory.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/menu", "/about"]);
    return okResult({ id: existing.id }, "Menu category deleted.");
  } catch (error) {
    return handleActionError(error, "deleteMenuCategoryAction");
  }
}

export async function createMenuItemAction(
  input: unknown
): Promise<ActionResult<AdminMenuItemRow>> {
  try {
    await requireServerActionAuth();
    const parsed = createMenuItemSchema.parse(input);

    const category = await prisma.menuCategory.findUnique({
      where: { id: parsed.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new AppError(404, "NOT_FOUND", "Selected menu category was not found.");
    }

    const slug = await resolveUniqueMenuItemSlug(parsed.name, parsed.slug);

    const created = await prisma.menuItem.create({
      data: {
        categoryId: category.id,
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        priceInPaise: parsed.priceInPaise ?? null,
        currency: parsed.currency,
        priceDisplayLabel: parsed.priceDisplayLabel ?? null,
        dietaryType: parsed.dietaryType,
        specialTags: parsed.specialTags,
        spiceLevel: parsed.spiceLevel ?? null,
        isFeatured: parsed.isFeatured,
        isRecommended: parsed.isRecommended,
        isAvailable: parsed.isAvailable,
        isOrderable: parsed.isOrderable,
        prepTimeMinutes: parsed.prepTimeMinutes ?? null,
        taxRateBps: parsed.taxRateBps ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
      include: { category: { select: { name: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/menu"]);
    return okResult(
      {
        id: created.id,
        categoryId: created.categoryId,
        categoryName: created.category.name,
        name: created.name,
        slug: created.slug,
        description: created.description,
        priceInPaise: created.priceInPaise,
        currency: created.currency,
        priceDisplayLabel: created.priceDisplayLabel,
        dietaryType: created.dietaryType,
        specialTags: created.specialTags,
        spiceLevel: created.spiceLevel,
        isFeatured: created.isFeatured,
        isRecommended: created.isRecommended,
        isAvailable: created.isAvailable,
        isOrderable: created.isOrderable,
        prepTimeMinutes: created.prepTimeMinutes,
        taxRateBps: created.taxRateBps,
        imageUrl: created.imageUrl,
        imageAlt: created.imageAlt,
        slotKey: created.slotKey,
        displayOrder: created.displayOrder,
        seoTitle: created.seoTitle,
        seoDescription: created.seoDescription,
        updatedAt: created.updatedAt.toISOString(),
      },
      "Menu item created."
    );
  } catch (error) {
    return handleActionError(error, "createMenuItemAction");
  }
}

export async function updateMenuItemAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminMenuItemRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updateMenuItemSchema.parse(input);

    const existing = await prisma.menuItem.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Menu item was not found.");
    }

    if (parsed.categoryId) {
      const cat = await prisma.menuCategory.findUnique({
        where: { id: parsed.categoryId },
        select: { id: true },
      });
      if (!cat) {
        throw new AppError(404, "NOT_FOUND", "Selected menu category was not found.");
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id: existing.id },
      data: parsed,
      include: { category: { select: { name: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/menu"]);
    return okResult(
      {
        id: updated.id,
        categoryId: updated.categoryId,
        categoryName: updated.category.name,
        name: updated.name,
        slug: updated.slug,
        description: updated.description,
        priceInPaise: updated.priceInPaise,
        currency: updated.currency,
        priceDisplayLabel: updated.priceDisplayLabel,
        dietaryType: updated.dietaryType,
        specialTags: updated.specialTags,
        spiceLevel: updated.spiceLevel,
        isFeatured: updated.isFeatured,
        isRecommended: updated.isRecommended,
        isAvailable: updated.isAvailable,
        isOrderable: updated.isOrderable,
        prepTimeMinutes: updated.prepTimeMinutes,
        taxRateBps: updated.taxRateBps,
        imageUrl: updated.imageUrl,
        imageAlt: updated.imageAlt,
        slotKey: updated.slotKey,
        displayOrder: updated.displayOrder,
        seoTitle: updated.seoTitle,
        seoDescription: updated.seoDescription,
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Menu item updated."
    );
  } catch (error) {
    return handleActionError(error, "updateMenuItemAction");
  }
}

export async function deleteMenuItemAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth();

    const existing = await prisma.menuItem.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Menu item was not found.");
    }

    await prisma.menuItem.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/menu"]);
    return okResult({ id: existing.id }, "Menu item deleted.");
  } catch (error) {
    return handleActionError(error, "deleteMenuItemAction");
  }
}

// ============================================================================
// Dining Areas Actions
// ============================================================================

export async function createDiningAreaAction(
  input: unknown
): Promise<ActionResult<AdminDiningAreaRow>> {
  try {
    await requireServerActionAuth();
    const parsed = createDiningAreaSchema.parse(input);
    const slug = await resolveUniqueDiningAreaSlug(parsed.name, parsed.slug);

    const created = await prisma.diningArea.create({
      data: {
        name: parsed.name,
        slug,
        areaType: parsed.areaType,
        shortTagline: parsed.shortTagline ?? null,
        description: parsed.description ?? null,
        highlights: parsed.highlights,
        capacity: parsed.capacity ?? null,
        minPartySize: parsed.minPartySize ?? null,
        maxPartySize: parsed.maxPartySize ?? null,
        isAirConditioned: parsed.isAirConditioned,
        isReservable: parsed.isReservable,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
    });

    revalidatePublicAndAdminPaths(["/", "/dining", "/bar-social", "/about"]);
    return okResult(
      {
        ...created,
        updatedAt: created.updatedAt.toISOString(),
      },
      "Dining area created."
    );
  } catch (error) {
    return handleActionError(error, "createDiningAreaAction");
  }
}

export async function updateDiningAreaAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminDiningAreaRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updateDiningAreaSchema.parse(input);

    const existing = await prisma.diningArea.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Dining area was not found.");
    }

    const updated = await prisma.diningArea.update({
      where: { id: existing.id },
      data: parsed,
    });

    revalidatePublicAndAdminPaths(["/", "/dining", "/bar-social", "/about"]);
    return okResult(
      {
        ...updated,
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Dining area updated."
    );
  } catch (error) {
    return handleActionError(error, "updateDiningAreaAction");
  }
}

export async function deleteDiningAreaAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.diningArea.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Dining area was not found.");
    }

    await prisma.diningArea.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/dining", "/bar-social", "/about"]);
    return okResult({ id: existing.id }, "Dining area deleted.");
  } catch (error) {
    return handleActionError(error, "deleteDiningAreaAction");
  }
}

// ============================================================================
// Rooms & Availability Actions
// ============================================================================

export async function createRoomAction(input: unknown): Promise<ActionResult<AdminRoomRow>> {
  try {
    await requireServerActionAuth();
    const parsed = createRoomSchema.parse(input);
    const slug = await resolveUniqueRoomSlug(parsed.name, parsed.slug);

    const created = await prisma.room.create({
      data: {
        name: parsed.name,
        slug,
        roomType: parsed.roomType,
        shortDescription: parsed.shortDescription ?? null,
        description: parsed.description ?? null,
        amenities: parsed.amenities,
        bedConfiguration: parsed.bedConfiguration ?? null,
        totalUnits: parsed.totalUnits ?? null,
        maxAdults: parsed.maxAdults ?? null,
        maxChildren: parsed.maxChildren ?? null,
        maxOccupancy: parsed.maxOccupancy ?? null,
        pricePerNightInPaise: parsed.pricePerNightInPaise ?? null,
        currency: parsed.currency,
        isAirConditioned: parsed.isAirConditioned,
        isBookableOnline: parsed.isBookableOnline,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
      include: {
        availability: { orderBy: { date: "asc" } },
      },
    });

    revalidatePublicAndAdminPaths(["/", "/rooms"]);
    return okResult(
      {
        ...created,
        updatedAt: created.updatedAt.toISOString(),
        availability: created.availability.map((av) => ({
          id: av.id,
          roomId: av.roomId,
          date: formatDateOnlyUTC(av.date),
          status: av.status,
          availableUnits: av.availableUnits,
          overridePriceInPaise: av.overridePriceInPaise,
          notes: av.notes,
        })),
      },
      "Room category created."
    );
  } catch (error) {
    return handleActionError(error, "createRoomAction");
  }
}

export async function updateRoomAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminRoomRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updateRoomSchema.parse(input);

    const existing = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Room category was not found.");
    }

    const updated = await prisma.room.update({
      where: { id: existing.id },
      data: parsed,
      include: {
        availability: { orderBy: { date: "asc" }, take: 120 },
      },
    });

    revalidatePublicAndAdminPaths(["/", "/rooms"]);
    return okResult(
      {
        ...updated,
        updatedAt: updated.updatedAt.toISOString(),
        availability: updated.availability.map((av) => ({
          id: av.id,
          roomId: av.roomId,
          date: formatDateOnlyUTC(av.date),
          status: av.status,
          availableUnits: av.availableUnits,
          overridePriceInPaise: av.overridePriceInPaise,
          notes: av.notes,
        })),
      },
      "Room category updated."
    );
  } catch (error) {
    return handleActionError(error, "updateRoomAction");
  }
}

export async function deleteRoomAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Room category was not found.");
    }

    await prisma.room.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/rooms"]);
    return okResult({ id: existing.id }, "Room category deleted.");
  } catch (error) {
    return handleActionError(error, "deleteRoomAction");
  }
}

export async function upsertRoomAvailabilityAction(
  roomId: string,
  input: unknown
): Promise<ActionResult<AdminRoomAvailabilityRow[]>> {
  try {
    await requireServerActionAuth();

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: { id: true },
    });
    if (!room) {
      throw new AppError(404, "NOT_FOUND", "Room category was not found.");
    }

    const parsed = upsertRoomAvailabilitySchema.parse(input);

    const entries =
      "entries" in parsed
        ? parsed.entries.map((entry) => ({
            date: parseDateOnlyUTC(entry.date),
            status: entry.status,
            availableUnits: entry.availableUnits ?? null,
            overridePriceInPaise: entry.overridePriceInPaise ?? null,
            notes: entry.notes ?? null,
          }))
        : enumerateInclusiveDates(parsed.startDate, parsed.endDate).map((dateIso) => ({
            date: parseDateOnlyUTC(dateIso),
            status: parsed.status,
            availableUnits: parsed.availableUnits ?? null,
            overridePriceInPaise: parsed.overridePriceInPaise ?? null,
            notes: parsed.notes ?? null,
          }));

    await prisma.$transaction(
      entries.map((entry) =>
        prisma.roomAvailability.upsert({
          where: {
            roomId_date: {
              roomId: room.id,
              date: entry.date,
            },
          },
          update: {
            status: entry.status,
            availableUnits: entry.availableUnits,
            overridePriceInPaise: entry.overridePriceInPaise,
            notes: entry.notes,
          },
          create: {
            roomId: room.id,
            date: entry.date,
            status: entry.status,
            availableUnits: entry.availableUnits,
            overridePriceInPaise: entry.overridePriceInPaise,
            notes: entry.notes,
          },
        })
      )
    );

    const rows = await prisma.roomAvailability.findMany({
      where: { roomId: room.id },
      orderBy: { date: "asc" },
      take: 120,
    });

    revalidatePublicAndAdminPaths(["/", "/rooms"]);
    return okResult(
      rows.map((av) => ({
        id: av.id,
        roomId: av.roomId,
        date: formatDateOnlyUTC(av.date),
        status: av.status,
        availableUnits: av.availableUnits,
        overridePriceInPaise: av.overridePriceInPaise,
        notes: av.notes,
      })),
      `Updated availability for ${entries.length} date(s).`
    );
  } catch (error) {
    return handleActionError(error, "upsertRoomAvailabilityAction");
  }
}

// ============================================================================
// Gallery Actions
// ============================================================================

export async function createGalleryImageAction(
  input: unknown
): Promise<ActionResult<AdminGalleryImageRow>> {
  try {
    const admin = await requireServerActionAuth();
    const parsed = createGalleryImageSchema.parse(input);

    const created = await prisma.galleryImage.create({
      data: {
        title: parsed.title,
        caption: parsed.caption ?? null,
        altText: parsed.altText,
        category: parsed.category,
        slotKey: parsed.slotKey ?? null,
        imageUrl: parsed.imageUrl,
        storageProvider: parsed.storageProvider,
        storageKey: parsed.storageKey ?? null,
        aspectRatio: parsed.aspectRatio,
        width: parsed.width ?? null,
        height: parsed.height ?? null,
        isFeatured: parsed.isFeatured,
        isPublished: parsed.isPublished,
        displayOrder: parsed.displayOrder,
        uploadedById: admin.id,
      },
      include: { uploadedBy: { select: { name: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/gallery"]);
    return okResult(
      {
        id: created.id,
        title: created.title,
        caption: created.caption,
        altText: created.altText,
        category: created.category,
        slotKey: created.slotKey,
        imageUrl: created.imageUrl,
        storageProvider: created.storageProvider,
        storageKey: created.storageKey,
        aspectRatio: created.aspectRatio,
        width: created.width,
        height: created.height,
        isFeatured: created.isFeatured,
        isPublished: created.isPublished,
        displayOrder: created.displayOrder,
        uploadedByName: created.uploadedBy?.name ?? null,
        updatedAt: created.updatedAt.toISOString(),
      },
      "Gallery image added."
    );
  } catch (error) {
    return handleActionError(error, "createGalleryImageAction");
  }
}

export async function updateGalleryImageAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminGalleryImageRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updateGalleryImageSchema.parse(input);

    const existing = await prisma.galleryImage.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Gallery image was not found.");
    }

    const updated = await prisma.galleryImage.update({
      where: { id: existing.id },
      data: parsed,
      include: { uploadedBy: { select: { name: true } } },
    });

    revalidatePublicAndAdminPaths(["/", "/gallery"]);
    return okResult(
      {
        id: updated.id,
        title: updated.title,
        caption: updated.caption,
        altText: updated.altText,
        category: updated.category,
        slotKey: updated.slotKey,
        imageUrl: updated.imageUrl,
        storageProvider: updated.storageProvider,
        storageKey: updated.storageKey,
        aspectRatio: updated.aspectRatio,
        width: updated.width,
        height: updated.height,
        isFeatured: updated.isFeatured,
        isPublished: updated.isPublished,
        displayOrder: updated.displayOrder,
        uploadedByName: updated.uploadedBy?.name ?? null,
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Gallery image updated."
    );
  } catch (error) {
    return handleActionError(error, "updateGalleryImageAction");
  }
}

export async function deleteGalleryImageAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth();

    const existing = await prisma.galleryImage.findUnique({
      where: { id },
      select: {
        id: true,
        storageProvider: true,
        storageKey: true,
      },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Gallery image was not found.");
    }

    await prisma.galleryImage.delete({ where: { id: existing.id } });

    if (existing.storageProvider === "LOCAL" && existing.storageKey) {
      await deleteLocalUploadIfExists(existing.storageKey);
    }

    revalidatePublicAndAdminPaths(["/", "/gallery"]);
    return okResult({ id: existing.id }, "Gallery image deleted.");
  } catch (error) {
    return handleActionError(error, "deleteGalleryImageAction");
  }
}

// ============================================================================
// Reviews / Testimonials Moderation Actions
// ============================================================================

export async function moderateTestimonialAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminTestimonialRow>> {
  try {
    const admin = await requireServerActionAuth();
    const parsed = moderateTestimonialSchema.parse(input);

    const existing = await prisma.testimonial.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Review was not found.");
    }

    const updated = await prisma.testimonial.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined
          ? {
              status: parsed.status,
              moderatedById: admin.id,
              moderatedAt: new Date(),
            }
          : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.moderationNotes !== undefined
          ? { moderationNotes: parsed.moderationNotes }
          : {}),
      },
      include: {
        moderatedBy: { select: { name: true } },
      },
    });

    revalidatePublicAndAdminPaths(["/", "/reviews"]);
    return okResult(
      {
        id: updated.id,
        guestName: updated.guestName,
        guestLocation: updated.guestLocation,
        visitContext: updated.visitContext,
        rating: updated.rating,
        title: updated.title,
        comment: updated.comment,
        status: updated.status,
        isFeatured: updated.isFeatured,
        moderationNotes: updated.moderationNotes,
        moderatedByName: updated.moderatedBy?.name ?? null,
        moderatedAt: updated.moderatedAt ? updated.moderatedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
      },
      "Review moderation saved."
    );
  } catch (error) {
    return handleActionError(error, "moderateTestimonialAction");
  }
}

export async function deleteTestimonialAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth(["ADMIN"]);

    const existing = await prisma.testimonial.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Review was not found.");
    }

    await prisma.testimonial.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/reviews"]);
    return okResult({ id: existing.id }, "Review deleted.");
  } catch (error) {
    return handleActionError(error, "deleteTestimonialAction");
  }
}

// ============================================================================
// Promotions Actions
// ============================================================================

export async function createPromotionAction(
  input: unknown
): Promise<ActionResult<AdminPromotionRow>> {
  try {
    await requireServerActionAuth();
    const parsed = createPromotionSchema.parse(input);

    if (parsed.startsAt && parsed.endsAt && parsed.endsAt < parsed.startsAt) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Promotion end date must be on or after the start date."
      );
    }

    const slug = await resolveUniquePromotionSlug(parsed.title, parsed.slug);

    const created = await prisma.promotion.create({
      data: {
        title: parsed.title,
        slug,
        badgeText: parsed.badgeText ?? null,
        summary: parsed.summary,
        description: parsed.description ?? null,
        promoType: parsed.promoType,
        promoCode: parsed.promoCode ?? null,
        discountLabel: parsed.discountLabel ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        startsAt: parsed.startsAt ?? null,
        endsAt: parsed.endsAt ?? null,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        displayOrder: parsed.displayOrder,
      },
    });

    revalidatePublicAndAdminPaths(["/"]);
    return okResult(
      {
        ...created,
        startsAt: created.startsAt ? created.startsAt.toISOString() : null,
        endsAt: created.endsAt ? created.endsAt.toISOString() : null,
        updatedAt: created.updatedAt.toISOString(),
      },
      "Promotion created."
    );
  } catch (error) {
    return handleActionError(error, "createPromotionAction");
  }
}

export async function updatePromotionAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminPromotionRow>> {
  try {
    await requireServerActionAuth();
    const parsed = updatePromotionSchema.parse(input);

    const existing = await prisma.promotion.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Promotion was not found.");
    }

    const nextStartsAt =
      parsed.startsAt !== undefined ? parsed.startsAt : existing.startsAt;
    const nextEndsAt = parsed.endsAt !== undefined ? parsed.endsAt : existing.endsAt;

    if (nextStartsAt && nextEndsAt && nextEndsAt < nextStartsAt) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Promotion end date must be on or after the start date."
      );
    }

    const updated = await prisma.promotion.update({
      where: { id: existing.id },
      data: parsed,
    });

    revalidatePublicAndAdminPaths(["/"]);
    return okResult(
      {
        ...updated,
        startsAt: updated.startsAt ? updated.startsAt.toISOString() : null,
        endsAt: updated.endsAt ? updated.endsAt.toISOString() : null,
        updatedAt: updated.updatedAt.toISOString(),
      },
      "Promotion updated."
    );
  } catch (error) {
    return handleActionError(error, "updatePromotionAction");
  }
}

export async function deletePromotionAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth();

    const existing = await prisma.promotion.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Promotion was not found.");
    }

    await prisma.promotion.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/"]);
    return okResult({ id: existing.id }, "Promotion deleted.");
  } catch (error) {
    return handleActionError(error, "deletePromotionAction");
  }
}

// ============================================================================
// Settings & Content Actions
// ============================================================================

export async function saveSettingsAction(
  input: unknown
): Promise<ActionResult<AdminSettingsSnapshot>> {
  try {
    const admin = await requireServerActionAuth();

    if (
      input &&
      typeof input === "object" &&
      !Array.isArray(input) &&
      Array.isArray((input as Record<string, unknown>).websiteSettings)
    ) {
      const entries = (input as { websiteSettings: unknown[] }).websiteSettings;
      for (const entry of entries) {
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
          if (
            Object.prototype.hasOwnProperty.call(entry, "adminOnly") ||
            Object.prototype.hasOwnProperty.call(entry, "isPublic")
          ) {
            throw new AppError(
              403,
              "FORBIDDEN",
              "Setting or mutating adminOnly or isPublic flags is not permitted."
            );
          }
        }
      }
    }

    const parsed = patchSettingsPayloadSchema.parse(input);

    const validatedSettings: Array<{
      key: WebsiteSettingKey;
      value: Prisma.InputJsonValue;
      meta: (typeof SETTING_METADATA)[WebsiteSettingKey];
    }> = [];

    if (parsed.websiteSettings) {
      for (const entry of parsed.websiteSettings) {
        if (!isAllowedWebsiteSettingKey(entry.key)) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            `Unknown website setting key: ${entry.key}`
          );
        }

        const existingSetting = await prisma.websiteSettings.findUnique({
          where: { key: entry.key },
          select: { adminOnly: true },
        });

        const requiresAdmin =
          isAdminOnlySettingKey(entry.key) || Boolean(existingSetting?.adminOnly);

        if (requiresAdmin && admin.role !== "ADMIN") {
          throw new AppError(
            403,
            "FORBIDDEN",
            `Only administrators may modify setting '${entry.key}'.`
          );
        }

        const validatedValue = parseWebsiteSettingValue(entry.key, entry.value);
        validatedSettings.push({
          key: entry.key,
          value: validatedValue as Prisma.InputJsonValue,
          meta: SETTING_METADATA[entry.key],
        });
      }
    }

    await prisma.$transaction(async (tx) => {
      if (parsed.businessInfo) {
        const info = parsed.businessInfo;
        const updateData: Prisma.BusinessInformationUncheckedUpdateInput = {
          updatedById: admin.id,
        };
        if (info.businessName !== undefined) updateData.businessName = info.businessName;
        if (info.tagline !== undefined) updateData.tagline = info.tagline;
        if (info.shortIntro !== undefined) updateData.shortIntro = info.shortIntro;
        if (info.aboutStory !== undefined) updateData.aboutStory = info.aboutStory;
        if (info.addressLine !== undefined) updateData.addressLine = info.addressLine;
        if (info.locality !== undefined) updateData.locality = info.locality;
        if (info.district !== undefined) updateData.district = info.district;
        if (info.state !== undefined) updateData.state = info.state;
        if (info.country !== undefined) updateData.country = info.country;
        if (info.postalCode !== undefined) updateData.postalCode = info.postalCode;
        if (info.primaryPhone !== undefined) updateData.primaryPhone = info.primaryPhone;
        if (info.secondaryPhone !== undefined) updateData.secondaryPhone = info.secondaryPhone;
        if (info.whatsappNumber !== undefined) updateData.whatsappNumber = info.whatsappNumber;
        if (info.publicEmail !== undefined) updateData.publicEmail = info.publicEmail;
        if (info.googleMapsUrl !== undefined) updateData.googleMapsUrl = info.googleMapsUrl;
        if (info.googleMapsEmbedUrl !== undefined) {
          updateData.googleMapsEmbedUrl = info.googleMapsEmbedUrl;
        }
        if (info.latitude !== undefined) updateData.latitude = info.latitude;
        if (info.longitude !== undefined) updateData.longitude = info.longitude;
        if (info.openingHours !== undefined) {
          updateData.openingHours = info.openingHours as Prisma.InputJsonValue;
        }
        if (info.barSocialSummary !== undefined) {
          updateData.barSocialSummary = info.barSocialSummary;
        }
        if (info.barSocialDisclaimer !== undefined) {
          updateData.barSocialDisclaimer = info.barSocialDisclaimer;
        }
        if (info.checkInTime !== undefined) updateData.checkInTime = info.checkInTime;
        if (info.checkOutTime !== undefined) updateData.checkOutTime = info.checkOutTime;

        await tx.businessInformation.upsert({
          where: { singletonKey: "default" },
          update: updateData,
          create: {
            singletonKey: "default",
            businessName: info.businessName ?? "Relax",
            tagline: info.tagline ?? null,
            shortIntro: info.shortIntro ?? null,
            aboutStory: info.aboutStory ?? null,
            addressLine: info.addressLine ?? null,
            locality: info.locality ?? "Tehatta",
            district: info.district ?? "Nadia",
            state: info.state ?? "West Bengal",
            country: info.country ?? "India",
            postalCode: info.postalCode ?? null,
            primaryPhone: info.primaryPhone ?? null,
            secondaryPhone: info.secondaryPhone ?? null,
            whatsappNumber: info.whatsappNumber ?? null,
            publicEmail: info.publicEmail ?? null,
            googleMapsUrl: info.googleMapsUrl ?? null,
            googleMapsEmbedUrl: info.googleMapsEmbedUrl ?? null,
            latitude: info.latitude ?? null,
            longitude: info.longitude ?? null,
            openingHours: (info.openingHours ?? []) as Prisma.InputJsonValue,
            barSocialSummary: info.barSocialSummary ?? null,
            barSocialDisclaimer: info.barSocialDisclaimer ?? null,
            checkInTime: info.checkInTime ?? null,
            checkOutTime: info.checkOutTime ?? null,
            updatedById: admin.id,
          },
        });
      }

      if (parsed.socialLinks) {
        for (const item of parsed.socialLinks) {
          if (item.id) {
            await tx.socialLink.upsert({
              where: { id: item.id },
              update: {
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
              create: {
                id: item.id,
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
            });
          } else {
            await tx.socialLink.create({
              data: {
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
            });
          }
        }
      }

      for (const setting of validatedSettings) {
        await tx.websiteSettings.upsert({
          where: { key: setting.key },
          update: {
            value: setting.value,
            category: setting.meta.category,
            isPublic: setting.meta.isPublic,
            adminOnly: setting.meta.adminOnly,
            updatedById: admin.id,
          },
          create: {
            key: setting.key,
            value: setting.value,
            category: setting.meta.category,
            description: setting.meta.description,
            isPublic: setting.meta.isPublic,
            adminOnly: setting.meta.adminOnly,
            updatedById: admin.id,
          },
        });
      }
    });

    revalidatePublicAndAdminPaths([
      "/",
      "/about",
      "/menu",
      "/dining",
      "/rooms",
      "/bar-social",
      "/gallery",
      "/reviews",
      "/contact",
    ]);

    const snapshot = await buildAdminSnapshot(admin);
    return okResult(snapshot.settings, "Settings saved.");
  } catch (error) {
    return handleActionError(error, "saveSettingsAction");
  }
}

export async function deleteSocialLinkAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireServerActionAuth();

    const existing = await prisma.socialLink.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Social link was not found.");
    }

    await prisma.socialLink.delete({ where: { id: existing.id } });
    revalidatePublicAndAdminPaths(["/", "/contact"]);
    return okResult({ id: existing.id }, "Social link removed.");
  } catch (error) {
    return handleActionError(error, "deleteSocialLinkAction");
  }
}

// ============================================================================
// Admin Users Management Actions (ADMIN Only)
// ============================================================================

export async function createAdminUserAction(
  input: unknown
): Promise<ActionResult<AdminUserRow>> {
  try {
    await requireServerActionAuth(["ADMIN"]);
    const parsed = createAdminUserSchema.parse(input);
    const passwordHash = await hashPassword(parsed.password);

    const created = await prisma.adminUser.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        role: parsed.role,
        isActive: parsed.isActive,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    revalidatePublicAndAdminPaths();
    return okResult(
      {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        isActive: created.isActive,
        lastLoginAt: created.lastLoginAt ? created.lastLoginAt.toISOString() : null,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
      "Staff/Admin user created."
    );
  } catch (error) {
    return handleActionError(error, "createAdminUserAction");
  }
}

export async function updateAdminUserAction(
  id: string,
  input: unknown
): Promise<ActionResult<AdminUserRow>> {
  try {
    const currentAdmin = await requireServerActionAuth(["ADMIN"]);
    const parsed = updateAdminUserSchema.parse(input);

    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Admin user was not found.");
    }

    if (target.id === currentAdmin.id) {
      if (parsed.isActive === false) {
        throw new AppError(
          409,
          "CONFLICT",
          "You cannot deactivate your own administrator account."
        );
      }
      if (parsed.role !== undefined && parsed.role !== "ADMIN") {
        throw new AppError(
          409,
          "CONFLICT",
          "You cannot demote your own administrator role."
        );
      }
    }

    const willStopBeingActiveAdmin =
      target.role === "ADMIN" &&
      target.isActive &&
      ((parsed.isActive !== undefined && parsed.isActive === false) ||
        (parsed.role !== undefined && parsed.role !== "ADMIN"));

    if (willStopBeingActiveAdmin) {
      const otherActiveAdmins = await prisma.adminUser.count({
        where: {
          role: "ADMIN",
          isActive: true,
          id: { not: target.id },
        },
      });
      if (otherActiveAdmins === 0) {
        throw new AppError(
          409,
          "CONFLICT",
          "Cannot deactivate or demote the last active administrator."
        );
      }
    }

    const updateData: {
      name?: string;
      email?: string;
      passwordHash?: string;
      role?: "ADMIN" | "STAFF";
      isActive?: boolean;
    } = {};

    if (parsed.name !== undefined) updateData.name = parsed.name;
    if (parsed.email !== undefined) updateData.email = parsed.email;
    if (parsed.role !== undefined) updateData.role = parsed.role;
    if (parsed.isActive !== undefined) updateData.isActive = parsed.isActive;
    if (parsed.password !== undefined) {
      updateData.passwordHash = await hashPassword(parsed.password);
    }

    const updated = await prisma.adminUser.update({
      where: { id: target.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    revalidatePublicAndAdminPaths();
    return okResult(
      {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
        lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
      "User account updated."
    );
  } catch (error) {
    return handleActionError(error, "updateAdminUserAction");
  }
}

export async function deleteAdminUserAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const currentAdmin = await requireServerActionAuth(["ADMIN"]);

    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Admin user was not found.");
    }

    if (target.id === currentAdmin.id) {
      throw new AppError(
        409,
        "CONFLICT",
        "You cannot delete your own administrator account."
      );
    }

    if (target.role === "ADMIN" && target.isActive) {
      const otherActiveAdmins = await prisma.adminUser.count({
        where: {
          role: "ADMIN",
          isActive: true,
          id: { not: target.id },
        },
      });
      if (otherActiveAdmins === 0) {
        throw new AppError(
          409,
          "CONFLICT",
          "Cannot delete the last active administrator."
        );
      }
    }

    await prisma.adminUser.delete({ where: { id: target.id } });
    revalidatePublicAndAdminPaths();
    return okResult({ id: target.id }, "User account deleted.");
  } catch (error) {
    return handleActionError(error, "deleteAdminUserAction");
  }
}
