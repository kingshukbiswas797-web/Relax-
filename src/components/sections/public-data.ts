import type { DietaryType, GalleryCategory, Prisma } from "@prisma/client";
import { AppError } from "@/lib/api-response";
import { checkRoomAvailabilityRange } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import type {
  AboutPageData,
  BarSocialConfig,
  BarSocialPageData,
  ContactPageData,
  DiningPageData,
  GalleryPageData,
  HeroContentConfig,
  HomePageData,
  HomepageSectionsConfig,
  ImageSlotOverridesMap,
  LoaderResult,
  MenuPageData,
  OpeningHourEntry,
  PublicBusinessInfo,
  PublicLayoutData,
  PublicMenuCategory,
  PublicMenuItem,
  PublicPromotion,
  PublicReviewStats,
  PublicRoom,
  PublicSocialLink,
  PublicTestimonial,
  ReviewsPageData,
  RoomsPageData,
  SeoGlobalConfig,
} from "@/components/sections/public-types";

export const DEFAULT_PUBLIC_BUSINESS_INFO: PublicBusinessInfo = {
  businessName: "Relax",
  tagline: "Modern Rustic Hospitality in the Heart of Tehatta",
  shortIntro:
    "A multi-space hospitality destination in Tehatta, West Bengal bringing together multi-cuisine family dining, signature biryani, tranquil cottage and garden seating, a calm social lounge, and family AC accommodation.",
  aboutStory: null,
  addressLine: null,
  locality: "Tehatta",
  district: "Nadia",
  state: "West Bengal",
  country: "India",
  postalCode: null,
  primaryPhone: null,
  secondaryPhone: null,
  whatsappNumber: null,
  publicEmail: null,
  googleMapsUrl: null,
  googleMapsEmbedUrl: null,
  latitude: null,
  longitude: null,
  openingHours: [],
  barSocialSummary:
    "A calm, contemporary lounge and social space designed for unhurried evening conversations in Tehatta.",
  barSocialDisclaimer:
    "Detailed lounge offerings and hosting timings are updated directly by the Relax hospitality team.",
  checkInTime: null,
  checkOutTime: null,
};

export const DEFAULT_HERO_CONTENT: HeroContentConfig = {
  eyebrow: "Tehatta, Nadia • West Bengal",
  headline: "Warm Rustic Dining, Open Lawns & Peaceful Family Stays",
  subheadline:
    "Welcome to Relax—where signature dum biryani, five distinct dining atmospheres, a calm social lounge, and air-conditioned family rooms come together in Tehatta.",
  primaryCtaLabel: "Explore Menu",
  primaryCtaHref: "/menu",
  secondaryCtaLabel: "Enquire for Tables & Rooms",
  secondaryCtaHref: "/rooms",
};

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionsConfig = {
  biryaniSpotlightTitle: "Signature Dum Biryani",
  biryaniSpotlightSubtitle:
    "Slow-sealed in aromatic saffron and whole spices—crafted daily as the heart of the Relax kitchen.",
  diningSectionTitle: "Five Ways to Gather & Dine",
  diningSectionSubtitle:
    "From cool AC dining halls and private rustic cottages to our open-air garden lawn.",
  roomsSectionTitle: "Family AC Accommodation",
  roomsSectionSubtitle:
    "Clean, restful air-conditioned rooms in Tehatta for visiting families and travellers.",
  showPromotionsStrip: true,
  showReviewsSection: true,
};

export const DEFAULT_BAR_SOCIAL_CONFIG: BarSocialConfig = {
  headline: "Bar & Social Space",
  subheading: "An unhurried lounge atmosphere in Tehatta",
  overview:
    "Designed for relaxed evening conversations and social get-togethers, our lounge area blends warm rustic textures with comfortable seating alongside kitchen starters.",
  highlights: [
    "Comfortable indoor lounge seating",
    "Warm evening lighting and composed ambience",
    "Hospitality details and timings managed directly by our team",
  ],
  note: "Lounge offerings and hosting hours are confirmed directly at the property or updated here by management.",
};

export const DEFAULT_SEO_GLOBAL: SeoGlobalConfig = {
  siteTitle: "Relax | Restaurant, Dining Spaces & Family AC Stays in Tehatta",
  titleTemplate: "%s | Relax, Tehatta",
  defaultDescription:
    "Relax in Tehatta, Nadia, West Bengal offers multi-cuisine dining, signature biryani, AC & cottage dining, garden lawn gatherings, lounge space, and family AC accommodation.",
};

export const EMPTY_REVIEW_STATS: PublicReviewStats = {
  totalApproved: 0,
  averageRating: null,
  breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parseOpeningHours(raw: unknown): OpeningHourEntry[] {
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

function parseHeroContent(raw: unknown): HeroContentConfig {
  const rec = asRecord(raw);
  if (!rec) return DEFAULT_HERO_CONTENT;
  return {
    eyebrow:
      typeof rec.eyebrow === "string" && rec.eyebrow.trim()
        ? rec.eyebrow.trim()
        : DEFAULT_HERO_CONTENT.eyebrow,
    headline:
      typeof rec.headline === "string" && rec.headline.trim()
        ? rec.headline.trim()
        : DEFAULT_HERO_CONTENT.headline,
    subheadline:
      typeof rec.subheadline === "string" && rec.subheadline.trim()
        ? rec.subheadline.trim()
        : DEFAULT_HERO_CONTENT.subheadline,
    primaryCtaLabel:
      typeof rec.primaryCtaLabel === "string" && rec.primaryCtaLabel.trim()
        ? rec.primaryCtaLabel.trim()
        : DEFAULT_HERO_CONTENT.primaryCtaLabel,
    primaryCtaHref:
      typeof rec.primaryCtaHref === "string" && rec.primaryCtaHref.trim()
        ? rec.primaryCtaHref.trim()
        : DEFAULT_HERO_CONTENT.primaryCtaHref,
    secondaryCtaLabel:
      typeof rec.secondaryCtaLabel === "string" && rec.secondaryCtaLabel.trim()
        ? rec.secondaryCtaLabel.trim()
        : DEFAULT_HERO_CONTENT.secondaryCtaLabel,
    secondaryCtaHref:
      typeof rec.secondaryCtaHref === "string" && rec.secondaryCtaHref.trim()
        ? rec.secondaryCtaHref.trim()
        : DEFAULT_HERO_CONTENT.secondaryCtaHref,
  };
}

function parseHomepageSections(raw: unknown): HomepageSectionsConfig {
  const rec = asRecord(raw);
  if (!rec) return DEFAULT_HOMEPAGE_SECTIONS;
  return {
    biryaniSpotlightTitle:
      typeof rec.biryaniSpotlightTitle === "string" && rec.biryaniSpotlightTitle.trim()
        ? rec.biryaniSpotlightTitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.biryaniSpotlightTitle,
    biryaniSpotlightSubtitle:
      typeof rec.biryaniSpotlightSubtitle === "string" && rec.biryaniSpotlightSubtitle.trim()
        ? rec.biryaniSpotlightSubtitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.biryaniSpotlightSubtitle,
    diningSectionTitle:
      typeof rec.diningSectionTitle === "string" && rec.diningSectionTitle.trim()
        ? rec.diningSectionTitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.diningSectionTitle,
    diningSectionSubtitle:
      typeof rec.diningSectionSubtitle === "string" && rec.diningSectionSubtitle.trim()
        ? rec.diningSectionSubtitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.diningSectionSubtitle,
    roomsSectionTitle:
      typeof rec.roomsSectionTitle === "string" && rec.roomsSectionTitle.trim()
        ? rec.roomsSectionTitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.roomsSectionTitle,
    roomsSectionSubtitle:
      typeof rec.roomsSectionSubtitle === "string" && rec.roomsSectionSubtitle.trim()
        ? rec.roomsSectionSubtitle.trim()
        : DEFAULT_HOMEPAGE_SECTIONS.roomsSectionSubtitle,
    showPromotionsStrip:
      typeof rec.showPromotionsStrip === "boolean"
        ? rec.showPromotionsStrip
        : DEFAULT_HOMEPAGE_SECTIONS.showPromotionsStrip,
    showReviewsSection:
      typeof rec.showReviewsSection === "boolean"
        ? rec.showReviewsSection
        : DEFAULT_HOMEPAGE_SECTIONS.showReviewsSection,
  };
}

function parseBarSocialConfig(raw: unknown): BarSocialConfig {
  const rec = asRecord(raw);
  if (!rec) return DEFAULT_BAR_SOCIAL_CONFIG;
  const highlights = Array.isArray(rec.highlights)
    ? rec.highlights.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : DEFAULT_BAR_SOCIAL_CONFIG.highlights;

  return {
    headline:
      typeof rec.headline === "string" && rec.headline.trim()
        ? rec.headline.trim()
        : DEFAULT_BAR_SOCIAL_CONFIG.headline,
    subheading:
      typeof rec.subheading === "string" && rec.subheading.trim()
        ? rec.subheading.trim()
        : DEFAULT_BAR_SOCIAL_CONFIG.subheading,
    overview:
      typeof rec.overview === "string" && rec.overview.trim()
        ? rec.overview.trim()
        : DEFAULT_BAR_SOCIAL_CONFIG.overview,
    highlights,
    note: typeof rec.note === "string" && rec.note.trim() ? rec.note.trim() : DEFAULT_BAR_SOCIAL_CONFIG.note,
  };
}

function parseSeoGlobal(raw: unknown): SeoGlobalConfig {
  const rec = asRecord(raw);
  if (!rec) return DEFAULT_SEO_GLOBAL;
  return {
    siteTitle:
      typeof rec.siteTitle === "string" && rec.siteTitle.trim()
        ? rec.siteTitle.trim()
        : DEFAULT_SEO_GLOBAL.siteTitle,
    titleTemplate:
      typeof rec.titleTemplate === "string" && rec.titleTemplate.trim()
        ? rec.titleTemplate.trim()
        : DEFAULT_SEO_GLOBAL.titleTemplate,
    defaultDescription:
      typeof rec.defaultDescription === "string" && rec.defaultDescription.trim()
        ? rec.defaultDescription.trim()
        : DEFAULT_SEO_GLOBAL.defaultDescription,
  };
}

function parseImageSlotOverrides(raw: unknown): ImageSlotOverridesMap {
  const rec = asRecord(raw);
  if (!rec) return {};
  const result: ImageSlotOverridesMap = {};
  for (const [slotKey, val] of Object.entries(rec)) {
    const entry = asRecord(val);
    if (!entry) continue;
    result[slotKey] = {
      url: typeof entry.url === "string" ? entry.url : null,
      alt: typeof entry.alt === "string" ? entry.alt : null,
    };
  }
  return result;
}

async function fetchPublicBusinessInfo(): Promise<PublicBusinessInfo> {
  const row = await prisma.businessInformation.findUnique({
    where: { singletonKey: "default" },
    select: {
      businessName: true,
      tagline: true,
      shortIntro: true,
      aboutStory: true,
      addressLine: true,
      locality: true,
      district: true,
      state: true,
      country: true,
      postalCode: true,
      primaryPhone: true,
      secondaryPhone: true,
      whatsappNumber: true,
      publicEmail: true,
      googleMapsUrl: true,
      googleMapsEmbedUrl: true,
      latitude: true,
      longitude: true,
      openingHours: true,
      barSocialSummary: true,
      barSocialDisclaimer: true,
      checkInTime: true,
      checkOutTime: true,
    },
  });

  if (!row) return DEFAULT_PUBLIC_BUSINESS_INFO;

  return {
    ...row,
    openingHours: parseOpeningHours(row.openingHours),
  };
}

async function fetchPublicSocialLinks(): Promise<PublicSocialLink[]> {
  const rows = await prisma.socialLink.findMany({
    where: {
      isActive: true,
      url: { not: null },
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      platform: true,
      label: true,
      url: true,
      handle: true,
      displayOrder: true,
    },
  });

  return rows.filter(
    (item): item is PublicSocialLink =>
      typeof item.url === "string" && item.url.trim().length > 0
  );
}

async function fetchPublicWebsiteSettingsMap(keys: string[]): Promise<Map<string, unknown>> {
  const rows = await prisma.websiteSettings.findMany({
    where: {
      isPublic: true,
      key: { in: keys },
    },
    select: {
      key: true,
      value: true,
    },
  });

  return new Map(rows.map((r) => [r.key, r.value]));
}

async function fetchApprovedReviewStats(): Promise<PublicReviewStats> {
  const grouped = await prisma.testimonial.groupBy({
    by: ["rating"],
    where: { status: "APPROVED" },
    _count: { rating: true },
  });

  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let totalApproved = 0;
  let weightedSum = 0;

  for (const row of grouped) {
    const rating = row.rating;
    const count = row._count.rating;
    if (rating >= 1 && rating <= 5) {
      breakdown[rating as 1 | 2 | 3 | 4 | 5] = count;
      totalApproved += count;
      weightedSum += rating * count;
    }
  }

  return {
    totalApproved,
    averageRating:
      totalApproved > 0 ? Number((weightedSum / totalApproved).toFixed(2)) : null,
    breakdown,
  };
}

function mapMenuItem(row: {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  priceInPaise: number | null;
  currency: string;
  priceDisplayLabel: string | null;
  dietaryType: DietaryType;
  specialTags: string[];
  spiceLevel: number | null;
  isFeatured: boolean;
  isRecommended: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  category: { name: string; slug: string };
}): PublicMenuItem {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    categorySlug: row.category.slug,
    name: row.name,
    slug: row.slug,
    description: row.description,
    priceInPaise: row.priceInPaise,
    currency: row.currency,
    priceDisplayLabel: row.priceDisplayLabel,
    dietaryType: row.dietaryType,
    specialTags: row.specialTags,
    spiceLevel: row.spiceLevel,
    isFeatured: row.isFeatured,
    isRecommended: row.isRecommended,
    imageUrl: row.imageUrl,
    imageAlt: row.imageAlt,
    slotKey: row.slotKey,
    displayOrder: row.displayOrder,
  };
}

export async function getPublicLayoutData(): Promise<LoaderResult<PublicLayoutData>> {
  try {
    const [businessInfo, socialLinks, settingsMap, reviewStats] = await Promise.all([
      fetchPublicBusinessInfo(),
      fetchPublicSocialLinks(),
      fetchPublicWebsiteSettingsMap(["seo_global", "image_slots"]),
      fetchApprovedReviewStats(),
    ]);

    return {
      ok: true,
      data: {
        businessInfo,
        socialLinks,
        seoGlobal: parseSeoGlobal(settingsMap.get("seo_global")),
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        reviewStats,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load live hospitality settings.",
      data: {
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        socialLinks: [],
        seoGlobal: DEFAULT_SEO_GLOBAL,
        imageSlotOverrides: {},
        reviewStats: EMPTY_REVIEW_STATS,
      },
    };
  }
}

export async function getHomePageData(): Promise<LoaderResult<HomePageData>> {
  try {
    const now = new Date();
    const [
      businessInfo,
      socialLinks,
      settingsMap,
      categoriesRaw,
      biryaniItemsRaw,
      recommendedItemsRaw,
      diningAreas,
      rooms,
      promotionsRaw,
      galleryRaw,
      reviewsRaw,
      reviewStats,
    ] = await Promise.all([
      fetchPublicBusinessInfo(),
      fetchPublicSocialLinks(),
      fetchPublicWebsiteSettingsMap([
        "hero_content",
        "homepage_sections",
        "bar_social_config",
        "image_slots",
      ]),
      prisma.menuCategory.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
          isFeatured: true,
          _count: {
            select: { items: { where: { isAvailable: true } } },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: {
          isAvailable: true,
          category: { isActive: true, slug: "biryani" },
        },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        take: 4,
        select: {
          id: true,
          categoryId: true,
          name: true,
          slug: true,
          description: true,
          priceInPaise: true,
          currency: true,
          priceDisplayLabel: true,
          dietaryType: true,
          specialTags: true,
          spiceLevel: true,
          isFeatured: true,
          isRecommended: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
          category: { select: { name: true, slug: true } },
        },
      }),
      prisma.menuItem.findMany({
        where: {
          isAvailable: true,
          isRecommended: true,
          category: { isActive: true },
        },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
        take: 6,
        select: {
          id: true,
          categoryId: true,
          name: true,
          slug: true,
          description: true,
          priceInPaise: true,
          currency: true,
          priceDisplayLabel: true,
          dietaryType: true,
          specialTags: true,
          spiceLevel: true,
          isFeatured: true,
          isRecommended: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
          category: { select: { name: true, slug: true } },
        },
      }),
      prisma.diningArea.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          areaType: true,
          shortTagline: true,
          description: true,
          highlights: true,
          capacity: true,
          minPartySize: true,
          maxPartySize: true,
          isAirConditioned: true,
          isReservable: true,
          isFeatured: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
        },
      }),
      prisma.room.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          roomType: true,
          shortDescription: true,
          description: true,
          amenities: true,
          bedConfiguration: true,
          totalUnits: true,
          maxAdults: true,
          maxChildren: true,
          maxOccupancy: true,
          pricePerNightInPaise: true,
          currency: true,
          isAirConditioned: true,
          isFeatured: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
        },
      }),
      prisma.promotion.findMany({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
          ],
        },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
        take: 4,
        select: {
          id: true,
          title: true,
          slug: true,
          badgeText: true,
          summary: true,
          description: true,
          promoType: true,
          promoCode: true,
          discountLabel: true,
          imageUrl: true,
          imageAlt: true,
          startsAt: true,
          endsAt: true,
          isFeatured: true,
        },
      }),
      prisma.galleryImage.findMany({
        where: { isPublished: true },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          caption: true,
          altText: true,
          category: true,
          slotKey: true,
          imageUrl: true,
          aspectRatio: true,
          width: true,
          height: true,
          isFeatured: true,
          displayOrder: true,
        },
      }),
      prisma.testimonial.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 4,
        select: {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          title: true,
          comment: true,
          isFeatured: true,
          createdAt: true,
        },
      }),
      fetchApprovedReviewStats(),
    ]);

    const featuredCategories: PublicMenuCategory[] = categoriesRaw.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl,
      imageAlt: c.imageAlt,
      slotKey: c.slotKey,
      displayOrder: c.displayOrder,
      isFeatured: c.isFeatured,
      itemCount: c._count.items,
    }));

    const activePromotions: PublicPromotion[] = promotionsRaw.map((p) => ({
      ...p,
      startsAt: p.startsAt ? p.startsAt.toISOString() : null,
      endsAt: p.endsAt ? p.endsAt.toISOString() : null,
    }));

    const approvedReviews: PublicTestimonial[] = reviewsRaw.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));

    return {
      ok: true,
      data: {
        businessInfo,
        socialLinks,
        heroContent: parseHeroContent(settingsMap.get("hero_content")),
        homepageSections: parseHomepageSections(settingsMap.get("homepage_sections")),
        barSocialConfig: parseBarSocialConfig(settingsMap.get("bar_social_config")),
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        biryaniItems: biryaniItemsRaw.map(mapMenuItem),
        featuredCategories,
        recommendedItems: recommendedItemsRaw.map(mapMenuItem),
        diningAreas,
        rooms,
        activePromotions,
        featuredGallery: galleryRaw,
        approvedReviews,
        reviewStats,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load homepage data right now.",
      data: {
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        socialLinks: [],
        heroContent: DEFAULT_HERO_CONTENT,
        homepageSections: DEFAULT_HOMEPAGE_SECTIONS,
        barSocialConfig: DEFAULT_BAR_SOCIAL_CONFIG,
        imageSlotOverrides: {},
        biryaniItems: [],
        featuredCategories: [],
        recommendedItems: [],
        diningAreas: [],
        rooms: [],
        activePromotions: [],
        featuredGallery: [],
        approvedReviews: [],
        reviewStats: EMPTY_REVIEW_STATS,
      },
    };
  }
}

export async function getAboutPageData(): Promise<LoaderResult<AboutPageData>> {
  try {
    const [businessInfo, settingsMap, diningAreasCount, categoriesCount] =
      await Promise.all([
        fetchPublicBusinessInfo(),
        fetchPublicWebsiteSettingsMap(["image_slots"]),
        prisma.diningArea.count({ where: { isActive: true } }),
        prisma.menuCategory.count({ where: { isActive: true } }),
      ]);

    return {
      ok: true,
      data: {
        businessInfo,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        diningAreasCount,
        categoriesCount,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load About page details.",
      data: {
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        imageSlotOverrides: {},
        diningAreasCount: 0,
        categoriesCount: 0,
      },
    };
  }
}

export async function getMenuPageData(filters?: {
  categorySlug?: string;
  dietaryType?: DietaryType;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<LoaderResult<MenuPageData>> {
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters?.pageSize ?? 24));

  try {
    const itemWhere: Prisma.MenuItemWhereInput = {
      isAvailable: true,
      category: {
        isActive: true,
        ...(filters?.categorySlug ? { slug: filters.categorySlug } : {}),
      },
      ...(filters?.dietaryType ? { dietaryType: filters.dietaryType } : {}),
      ...(filters?.search?.trim()
        ? {
            OR: [
              { name: { contains: filters.search.trim(), mode: "insensitive" } },
              { description: { contains: filters.search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [categoriesRaw, total, itemsRaw, recommendedRaw, settingsMap] =
      await Promise.all([
        prisma.menuCategory.findMany({
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
            imageAlt: true,
            slotKey: true,
            displayOrder: true,
            isFeatured: true,
            _count: {
              select: { items: { where: { isAvailable: true } } },
            },
          },
        }),
        prisma.menuItem.count({ where: itemWhere }),
        prisma.menuItem.findMany({
          where: itemWhere,
          orderBy: [
            { isFeatured: "desc" },
            { isRecommended: "desc" },
            { displayOrder: "asc" },
            { name: "asc" },
          ],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: {
            id: true,
            categoryId: true,
            name: true,
            slug: true,
            description: true,
            priceInPaise: true,
            currency: true,
            priceDisplayLabel: true,
            dietaryType: true,
            specialTags: true,
            spiceLevel: true,
            isFeatured: true,
            isRecommended: true,
            imageUrl: true,
            imageAlt: true,
            slotKey: true,
            displayOrder: true,
            category: { select: { name: true, slug: true } },
          },
        }),
        prisma.menuItem.findMany({
          where: {
            isAvailable: true,
            isRecommended: true,
            category: { isActive: true },
          },
          orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
          take: 4,
          select: {
            id: true,
            categoryId: true,
            name: true,
            slug: true,
            description: true,
            priceInPaise: true,
            currency: true,
            priceDisplayLabel: true,
            dietaryType: true,
            specialTags: true,
            spiceLevel: true,
            isFeatured: true,
            isRecommended: true,
            imageUrl: true,
            imageAlt: true,
            slotKey: true,
            displayOrder: true,
            category: { select: { name: true, slug: true } },
          },
        }),
        fetchPublicWebsiteSettingsMap(["image_slots"]),
      ]);

    const categories: PublicMenuCategory[] = categoriesRaw.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      imageUrl: c.imageUrl,
      imageAlt: c.imageAlt,
      slotKey: c.slotKey,
      displayOrder: c.displayOrder,
      isFeatured: c.isFeatured,
      itemCount: c._count.items,
    }));

    return {
      ok: true,
      data: {
        categories,
        items: itemsRaw.map(mapMenuItem),
        recommendedItems: recommendedRaw.map(mapMenuItem),
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load the menu catalog right now.",
      data: {
        categories: [],
        items: [],
        recommendedItems: [],
        imageSlotOverrides: {},
        total: 0,
        page,
        pageSize,
        totalPages: 1,
      },
    };
  }
}

export async function getDiningPageData(): Promise<LoaderResult<DiningPageData>> {
  try {
    const [diningAreas, settingsMap] = await Promise.all([
      prisma.diningArea.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          areaType: true,
          shortTagline: true,
          description: true,
          highlights: true,
          capacity: true,
          minPartySize: true,
          maxPartySize: true,
          isAirConditioned: true,
          isReservable: true,
          isFeatured: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
        },
      }),
      fetchPublicWebsiteSettingsMap(["image_slots"]),
    ]);

    return {
      ok: true,
      data: {
        diningAreas,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load dining spaces right now.",
      data: {
        diningAreas: [],
        imageSlotOverrides: {},
      },
    };
  }
}

export async function getRoomsPageData(availabilityQuery?: {
  checkIn?: string;
  checkOut?: string;
}): Promise<LoaderResult<RoomsPageData>> {
  try {
    const [roomsRaw, businessInfo, settingsMap] = await Promise.all([
      prisma.room.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          roomType: true,
          shortDescription: true,
          description: true,
          amenities: true,
          bedConfiguration: true,
          totalUnits: true,
          maxAdults: true,
          maxChildren: true,
          maxOccupancy: true,
          pricePerNightInPaise: true,
          currency: true,
          isAirConditioned: true,
          isFeatured: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
        },
      }),
      fetchPublicBusinessInfo(),
      fetchPublicWebsiteSettingsMap(["image_slots"]),
    ]);

    let availabilityQueryError: string | undefined;
    let rooms: PublicRoom[] = roomsRaw;

    if (availabilityQuery?.checkIn && availabilityQuery?.checkOut) {
      try {
        const enriched = await Promise.all(
          roomsRaw.map(async (room) => {
            const summary = await checkRoomAvailabilityRange(
              room.id,
              availabilityQuery.checkIn!,
              availabilityQuery.checkOut!,
              1
            );
            return {
              ...room,
              availabilitySummary: {
                checkIn: summary.checkIn,
                checkOut: summary.checkOut,
                nights: summary.nights,
                status: summary.status,
                minAvailableUnits: summary.minAvailableUnits,
                unavailableDates: summary.unavailableDates,
              },
            };
          })
        );
        rooms = enriched;
      } catch (err) {
        availabilityQueryError =
          err instanceof AppError
            ? err.message
            : "Please select valid check-in and check-out dates.";
      }
    }

    return {
      ok: true,
      data: {
        rooms,
        businessInfo,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        availabilityQueryError,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load accommodation details right now.",
      data: {
        rooms: [],
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        imageSlotOverrides: {},
      },
    };
  }
}

export async function getBarSocialPageData(): Promise<LoaderResult<BarSocialPageData>> {
  try {
    const [barSocialArea, businessInfo, settingsMap] = await Promise.all([
      prisma.diningArea.findFirst({
        where: { isActive: true, areaType: "BAR_SOCIAL" },
        orderBy: [{ displayOrder: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          areaType: true,
          shortTagline: true,
          description: true,
          highlights: true,
          capacity: true,
          minPartySize: true,
          maxPartySize: true,
          isAirConditioned: true,
          isReservable: true,
          isFeatured: true,
          imageUrl: true,
          imageAlt: true,
          slotKey: true,
          displayOrder: true,
        },
      }),
      fetchPublicBusinessInfo(),
      fetchPublicWebsiteSettingsMap(["bar_social_config", "image_slots"]),
    ]);

    return {
      ok: true,
      data: {
        barSocialArea,
        barSocialConfig: parseBarSocialConfig(settingsMap.get("bar_social_config")),
        businessInfo,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load Bar & Social Space details right now.",
      data: {
        barSocialArea: null,
        barSocialConfig: DEFAULT_BAR_SOCIAL_CONFIG,
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        imageSlotOverrides: {},
      },
    };
  }
}

export async function getGalleryPageData(filters?: {
  category?: GalleryCategory;
  page?: number;
  pageSize?: number;
}): Promise<LoaderResult<GalleryPageData>> {
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters?.pageSize ?? 18));

  try {
    const where: Prisma.GalleryImageWhereInput = {
      isPublished: true,
      ...(filters?.category ? { category: filters.category } : {}),
    };

    const [total, images, groupedCounts, settingsMap] = await Promise.all([
      prisma.galleryImage.count({ where }),
      prisma.galleryImage.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          title: true,
          caption: true,
          altText: true,
          category: true,
          slotKey: true,
          imageUrl: true,
          aspectRatio: true,
          width: true,
          height: true,
          isFeatured: true,
          displayOrder: true,
        },
      }),
      prisma.galleryImage.groupBy({
        by: ["category"],
        where: { isPublished: true },
        _count: { category: true },
      }),
      fetchPublicWebsiteSettingsMap(["image_slots"]),
    ]);

    const categoryCounts: Partial<Record<GalleryCategory, number>> = {};
    for (const row of groupedCounts) {
      categoryCounts[row.category] = row._count.category;
    }

    return {
      ok: true,
      data: {
        images,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        categoryCounts,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load the gallery right now.",
      data: {
        images: [],
        imageSlotOverrides: {},
        total: 0,
        page,
        pageSize,
        totalPages: 1,
        categoryCounts: {},
      },
    };
  }
}

export async function getReviewsPageData(filters?: {
  page?: number;
  pageSize?: number;
}): Promise<LoaderResult<ReviewsPageData>> {
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, filters?.pageSize ?? 6));

  try {
    const where: Prisma.TestimonialWhereInput = { status: "APPROVED" };

    const [total, reviewsRaw, stats] = await Promise.all([
      prisma.testimonial.count({ where }),
      prisma.testimonial.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          title: true,
          comment: true,
          isFeatured: true,
          createdAt: true,
        },
      }),
      fetchApprovedReviewStats(),
    ]);

    const reviews: PublicTestimonial[] = reviewsRaw.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));

    return {
      ok: true,
      data: {
        reviews,
        stats,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load guest reviews right now.",
      data: {
        reviews: [],
        stats: EMPTY_REVIEW_STATS,
        total: 0,
        page,
        pageSize,
        totalPages: 1,
      },
    };
  }
}

export async function getContactPageData(): Promise<LoaderResult<ContactPageData>> {
  try {
    const [businessInfo, socialLinks, settingsMap] = await Promise.all([
      fetchPublicBusinessInfo(),
      fetchPublicSocialLinks(),
      fetchPublicWebsiteSettingsMap(["image_slots"]),
    ]);

    return {
      ok: true,
      data: {
        businessInfo,
        socialLinks,
        imageSlotOverrides: parseImageSlotOverrides(settingsMap.get("image_slots")),
      },
    };
  } catch {
    return {
      ok: false,
      error: "Unable to load contact details right now.",
      data: {
        businessInfo: DEFAULT_PUBLIC_BUSINESS_INFO,
        socialLinks: [],
        imageSlotOverrides: {},
      },
    };
  }
}
