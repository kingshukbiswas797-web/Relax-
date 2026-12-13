import { prisma } from "@/lib/db";
import {
  resolveImageSlots,
  type ImageSlotKey,
  type ResolvedImageSlot,
} from "@/lib/image-slots";
import {
  FALLBACK_BAR_SOCIAL,
  FALLBACK_BUSINESS_INFO,
  FALLBACK_HOMEPAGE_SECTIONS,
  type BarSocialCopy,
  type HomepageSectionsCopy,
  type PublicBusinessInfo,
  type PublicDiningArea,
  type PublicGalleryItem,
  type PublicMenuCategory,
  type PublicMenuItem,
  type PublicPromotion,
  type PublicRoom,
  type PublicTestimonial,
} from "./public-types";

export * from "./public-types";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function readString(
  obj: Record<string, unknown>,
  key: string,
  fallback: string
): string {
  const val = obj[key];
  return typeof val === "string" && val.trim() ? val.trim() : fallback;
}

function parseHomepageSections(raw: unknown): HomepageSectionsCopy {
  const obj = asRecord(raw);
  return {
    heroTitle: readString(obj, "heroTitle", FALLBACK_HOMEPAGE_SECTIONS.heroTitle),
    heroSubtitle: readString(
      obj,
      "heroSubtitle",
      FALLBACK_HOMEPAGE_SECTIONS.heroSubtitle
    ),
    biryaniSpotlightTitle: readString(
      obj,
      "biryaniSpotlightTitle",
      FALLBACK_HOMEPAGE_SECTIONS.biryaniSpotlightTitle
    ),
    biryaniSpotlightSubtitle: readString(
      obj,
      "biryaniSpotlightSubtitle",
      FALLBACK_HOMEPAGE_SECTIONS.biryaniSpotlightSubtitle
    ),
    diningSectionTitle: readString(
      obj,
      "diningSectionTitle",
      FALLBACK_HOMEPAGE_SECTIONS.diningSectionTitle
    ),
    diningSectionSubtitle: readString(
      obj,
      "diningSectionSubtitle",
      FALLBACK_HOMEPAGE_SECTIONS.diningSectionSubtitle
    ),
    roomsSectionTitle: readString(
      obj,
      "roomsSectionTitle",
      FALLBACK_HOMEPAGE_SECTIONS.roomsSectionTitle
    ),
    roomsSectionSubtitle: readString(
      obj,
      "roomsSectionSubtitle",
      FALLBACK_HOMEPAGE_SECTIONS.roomsSectionSubtitle
    ),
  };
}

function parseBarSocialContent(raw: unknown): BarSocialCopy {
  const obj = asRecord(raw);
  const rawHighlights = Array.isArray(obj.highlights)
    ? obj.highlights.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().length > 0
      )
    : [];

  return {
    headline: readString(obj, "headline", FALLBACK_BAR_SOCIAL.headline),
    description: readString(obj, "description", FALLBACK_BAR_SOCIAL.description),
    highlights:
      rawHighlights.length > 0 ? rawHighlights : FALLBACK_BAR_SOCIAL.highlights,
    timingsNote: readString(obj, "timingsNote", FALLBACK_BAR_SOCIAL.timingsNote),
  };
}

export interface HomePageData {
  businessInfo: PublicBusinessInfo;
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
  homepageSections: HomepageSectionsCopy;
  featuredDishes: PublicMenuItem[];
  diningAreas: PublicDiningArea[];
  rooms: PublicRoom[];
  galleryPreview: PublicGalleryItem[];
  testimonials: PublicTestimonial[];
  promotions: PublicPromotion[];
}

export async function loadHomePageData(): Promise<HomePageData> {
  const defaultSlots = resolveImageSlots(null);

  try {
    const now = new Date();

    const [
      business,
      settings,
      featuredDishesRaw,
      diningAreas,
      roomsRaw,
      galleryPreview,
      testimonialsRaw,
      promotions,
    ] = await Promise.all([
      prisma.businessInformation.findUnique({ where: { id: "primary" } }),
      prisma.websiteSetting.findMany({
        where: {
          isPublic: true,
          key: { in: ["images.slots", "homepage.sections"] },
        },
      }),
      prisma.menuItem.findMany({
        where: {
          isAvailable: true,
          category: { isActive: true },
          OR: [
            { isFeatured: true },
            { isSpecialRecommendation: true },
            { category: { slug: "biryani" } },
          ],
        },
        orderBy: [
          { isSpecialRecommendation: "desc" },
          { isFeatured: "desc" },
          { displayOrder: "asc" },
          { name: "asc" },
        ],
        take: 6,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              isFeatured: true,
            },
          },
        },
      }),
      prisma.diningArea.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.room.findMany({
        where: { isAvailable: true },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        take: 4,
      }),
      prisma.galleryImage.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          altText: true,
          caption: true,
          category: true,
          imageUrl: true,
          imageSlotKey: true,
          aspectRatio: true,
          isFeatured: true,
        },
      }),
      prisma.testimonial.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 3,
        select: {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          comment: true,
          isFeatured: true,
          createdAt: true,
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
          subtitle: true,
          description: true,
          badgeText: true,
          promotionType: true,
          imageUrl: true,
          ctaLabel: true,
          ctaHref: true,
        },
      }),
    ]);

    const slotsSetting = settings.find((s) => s.key === "images.slots");
    const homepageSetting = settings.find((s) => s.key === "homepage.sections");

    return {
      businessInfo: business ?? FALLBACK_BUSINESS_INFO,
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      homepageSections: parseHomepageSections(homepageSetting?.valueJson),
      featuredDishes: featuredDishesRaw.map((item) => ({
        id: item.id,
        categoryId: item.categoryId,
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price !== null ? Number(item.price) : null,
        priceNote: item.priceNote,
        currency: item.currency,
        imageUrl: item.imageUrl,
        imageSlotKey: item.imageSlotKey,
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        isSpecialRecommendation: item.isSpecialRecommendation,
        dietaryType: item.dietaryType,
        spiceLevel: item.spiceLevel,
        tags: item.tags,
        displayOrder: item.displayOrder,
        category: item.category,
      })),
      diningAreas: diningAreas.map((area) => ({
        id: area.id,
        name: area.name,
        slug: area.slug,
        areaType: area.areaType,
        description: area.description,
        capacity: area.capacity,
        seatingNotes: area.seatingNotes,
        features: area.features,
        imageUrl: area.imageUrl,
        imageSlotKey: area.imageSlotKey,
        isAc: area.isAc,
        displayOrder: area.displayOrder,
      })),
      rooms: roomsRaw.map((room) => ({
        id: room.id,
        name: room.name,
        slug: room.slug,
        description: room.description,
        isAc: room.isAc,
        bedConfiguration: room.bedConfiguration,
        maxOccupancy: room.maxOccupancy,
        totalUnits: room.totalUnits,
        facilities: room.facilities,
        photos: room.photos,
        imageSlotKey: room.imageSlotKey,
        pricePerNight:
          room.pricePerNight !== null ? Number(room.pricePerNight) : null,
        priceNote: room.priceNote,
        availabilityNote: room.availabilityNote,
        isFeatured: room.isFeatured,
      })),
      galleryPreview,
      testimonials: testimonialsRaw.map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
      })),
      promotions,
    };
  } catch {
    return {
      businessInfo: FALLBACK_BUSINESS_INFO,
      imageSlots: defaultSlots,
      homepageSections: FALLBACK_HOMEPAGE_SECTIONS,
      featuredDishes: [],
      diningAreas: [],
      rooms: [],
      galleryPreview: [],
      testimonials: [],
      promotions: [],
    };
  }
}

export interface AboutPageData {
  businessInfo: PublicBusinessInfo;
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
  homepageSections: HomepageSectionsCopy;
  diningAreaCount: number;
  diningAreaNames: string[];
  hasRooms: boolean;
}

export async function loadAboutPageData(): Promise<AboutPageData> {
  const defaultSlots = resolveImageSlots(null);

  try {
    const [business, settings, diningAreas, roomCount] = await Promise.all([
      prisma.businessInformation.findUnique({ where: { id: "primary" } }),
      prisma.websiteSetting.findMany({
        where: {
          isPublic: true,
          key: { in: ["images.slots", "homepage.sections"] },
        },
      }),
      prisma.diningArea.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: { name: true },
      }),
      prisma.room.count({ where: { isAvailable: true } }),
    ]);

    const slotsSetting = settings.find((s) => s.key === "images.slots");
    const homepageSetting = settings.find((s) => s.key === "homepage.sections");

    return {
      businessInfo: business ?? FALLBACK_BUSINESS_INFO,
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      homepageSections: parseHomepageSections(homepageSetting?.valueJson),
      diningAreaCount: diningAreas.length,
      diningAreaNames: diningAreas.map((d) => d.name),
      hasRooms: roomCount > 0,
    };
  } catch {
    return {
      businessInfo: FALLBACK_BUSINESS_INFO,
      imageSlots: defaultSlots,
      homepageSections: FALLBACK_HOMEPAGE_SECTIONS,
      diningAreaCount: 5,
      diningAreaNames: [
        "AC Dining 1",
        "AC Dining 2",
        "Indoor Dining 3",
        "Cottage Dining",
        "Garden and Lawn",
      ],
      hasRooms: true,
    };
  }
}

export interface MenuPageInitialData {
  categories: PublicMenuCategory[];
  initialItems: PublicMenuItem[];
  initialMeta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
  homepageSections: HomepageSectionsCopy;
}

export async function loadMenuPageInitialData(
  categorySlug?: string
): Promise<MenuPageInitialData> {
  const defaultSlots = resolveImageSlots(null);
  const limit = 12;
  const normalizedCategory =
    categorySlug && categorySlug.trim() ? categorySlug.trim() : undefined;

  try {
    const itemWhere = {
      isAvailable: true,
      category: {
        isActive: true,
        ...(normalizedCategory ? { slug: normalizedCategory } : {}),
      },
    };

    const [categoriesRaw, itemsRaw, totalItems, settings] = await Promise.all([
      prisma.menuCategory.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              items: { where: { isAvailable: true } },
            },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: itemWhere,
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        take: limit,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              isFeatured: true,
            },
          },
        },
      }),
      prisma.menuItem.count({
        where: itemWhere,
      }),
      prisma.websiteSetting.findMany({
        where: {
          isPublic: true,
          key: { in: ["images.slots", "homepage.sections"] },
        },
      }),
    ]);

    const slotsSetting = settings.find((s) => s.key === "images.slots");
    const homepageSetting = settings.find((s) => s.key === "homepage.sections");

    return {
      categories: categoriesRaw.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        displayOrder: cat.displayOrder,
        isFeatured: cat.isFeatured,
        itemCount: cat._count.items,
      })),
      initialItems: itemsRaw.map((item) => ({
        id: item.id,
        categoryId: item.categoryId,
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price !== null ? Number(item.price) : null,
        priceNote: item.priceNote,
        currency: item.currency,
        imageUrl: item.imageUrl,
        imageSlotKey: item.imageSlotKey,
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        isSpecialRecommendation: item.isSpecialRecommendation,
        dietaryType: item.dietaryType,
        spiceLevel: item.spiceLevel,
        tags: item.tags,
        displayOrder: item.displayOrder,
        category: item.category,
      })),
      initialMeta: {
        page: 1,
        limit,
        total: totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      homepageSections: parseHomepageSections(homepageSetting?.valueJson),
    };
  } catch {
    return {
      categories: [],
      initialItems: [],
      initialMeta: { page: 1, limit, total: 0, totalPages: 1 },
      imageSlots: defaultSlots,
      homepageSections: FALLBACK_HOMEPAGE_SECTIONS,
    };
  }
}

export interface BarSocialPageData {
  businessInfo: PublicBusinessInfo;
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
  barSocialContent: BarSocialCopy;
}

export async function loadBarSocialPageData(): Promise<BarSocialPageData> {
  const defaultSlots = resolveImageSlots(null);

  try {
    const [business, settings] = await Promise.all([
      prisma.businessInformation.findUnique({ where: { id: "primary" } }),
      prisma.websiteSetting.findMany({
        where: {
          isPublic: true,
          key: { in: ["images.slots", "bar_social.content"] },
        },
      }),
    ]);

    const slotsSetting = settings.find((s) => s.key === "images.slots");
    const barSetting = settings.find((s) => s.key === "bar_social.content");

    return {
      businessInfo: business ?? FALLBACK_BUSINESS_INFO,
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      barSocialContent: parseBarSocialContent(barSetting?.valueJson),
    };
  } catch {
    return {
      businessInfo: FALLBACK_BUSINESS_INFO,
      imageSlots: defaultSlots,
      barSocialContent: FALLBACK_BAR_SOCIAL,
    };
  }
}
