import type {
  DietaryType,
  DiningAreaType,
  GalleryCategory,
  PromotionType,
  SocialPlatform,
} from "@prisma/client";
import type { RoomAvailabilitySummary } from "@/lib/booking-engine";
import type { SlotMediaOverride } from "@/lib/image-slots";

export type OpeningHourEntry = {
  label: string;
  hours: string;
  isClosed: boolean;
};

export type PublicBusinessInfo = {
  businessName: string;
  tagline: string | null;
  shortIntro: string | null;
  aboutStory: string | null;
  addressLine: string | null;
  locality: string;
  district: string;
  state: string;
  country: string;
  postalCode: string | null;
  primaryPhone: string | null;
  secondaryPhone: string | null;
  whatsappNumber: string | null;
  publicEmail: string | null;
  googleMapsUrl: string | null;
  googleMapsEmbedUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  openingHours: OpeningHourEntry[];
  barSocialSummary: string | null;
  barSocialDisclaimer: string | null;
  checkInTime: string | null;
  checkOutTime: string | null;
};

export type PublicSocialLink = {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  handle: string | null;
  displayOrder: number;
};

export type HeroContentConfig = {
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
};

export type HomepageSectionsConfig = {
  biryaniSpotlightTitle: string;
  biryaniSpotlightSubtitle: string;
  diningSectionTitle: string;
  diningSectionSubtitle: string;
  roomsSectionTitle: string;
  roomsSectionSubtitle: string;
  showPromotionsStrip: boolean;
  showReviewsSection: boolean;
};

export type BarSocialConfig = {
  headline: string;
  subheading: string;
  overview: string;
  highlights: string[];
  note: string | null;
};

export type SeoGlobalConfig = {
  siteTitle: string;
  titleTemplate: string;
  defaultDescription: string;
};

export type ImageSlotOverridesMap = Record<string, SlotMediaOverride>;

export type PublicMenuCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  isFeatured: boolean;
  itemCount: number;
};

export type PublicMenuItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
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
};

export type PublicDiningArea = {
  id: string;
  name: string;
  slug: string;
  areaType: DiningAreaType;
  shortTagline: string | null;
  description: string | null;
  highlights: string[];
  capacity: number | null;
  minPartySize: number | null;
  maxPartySize: number | null;
  isAirConditioned: boolean;
  isReservable: boolean;
  isFeatured: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
};

export type PublicRoom = {
  id: string;
  name: string;
  slug: string;
  roomType: string;
  shortDescription: string | null;
  description: string | null;
  amenities: string[];
  bedConfiguration: string | null;
  totalUnits: number | null;
  maxAdults: number | null;
  maxChildren: number | null;
  maxOccupancy: number | null;
  pricePerNightInPaise: number | null;
  currency: string;
  isAirConditioned: boolean;
  isFeatured: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  availabilitySummary?: RoomAvailabilitySummary;
};

export type PublicGalleryImage = {
  id: string;
  title: string;
  caption: string | null;
  altText: string;
  category: GalleryCategory;
  slotKey: string | null;
  imageUrl: string;
  aspectRatio: string;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
  displayOrder: number;
};

export type PublicTestimonial = {
  id: string;
  guestName: string;
  guestLocation: string | null;
  visitContext: string | null;
  rating: number;
  title: string | null;
  comment: string;
  isFeatured: boolean;
  createdAt: string;
};

export type PublicReviewStats = {
  totalApproved: number;
  averageRating: number | null;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
};

export type PublicPromotion = {
  id: string;
  title: string;
  slug: string;
  badgeText: string | null;
  summary: string;
  description: string | null;
  promoType: PromotionType;
  promoCode: string | null;
  discountLabel: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isFeatured: boolean;
};

export type LoaderResult<T> = {
  ok: boolean;
  data: T;
  error?: string;
};

export type PublicLayoutData = {
  businessInfo: PublicBusinessInfo;
  socialLinks: PublicSocialLink[];
  seoGlobal: SeoGlobalConfig;
  imageSlotOverrides: ImageSlotOverridesMap;
  reviewStats: PublicReviewStats;
};

export type HomePageData = {
  businessInfo: PublicBusinessInfo;
  socialLinks: PublicSocialLink[];
  heroContent: HeroContentConfig;
  homepageSections: HomepageSectionsConfig;
  barSocialConfig: BarSocialConfig;
  imageSlotOverrides: ImageSlotOverridesMap;
  biryaniItems: PublicMenuItem[];
  featuredCategories: PublicMenuCategory[];
  recommendedItems: PublicMenuItem[];
  diningAreas: PublicDiningArea[];
  rooms: PublicRoom[];
  activePromotions: PublicPromotion[];
  featuredGallery: PublicGalleryImage[];
  approvedReviews: PublicTestimonial[];
  reviewStats: PublicReviewStats;
};

export type AboutPageData = {
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
  diningAreasCount: number;
  categoriesCount: number;
};

export type MenuPageData = {
  categories: PublicMenuCategory[];
  items: PublicMenuItem[];
  recommendedItems: PublicMenuItem[];
  imageSlotOverrides: ImageSlotOverridesMap;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type DiningPageData = {
  diningAreas: PublicDiningArea[];
  imageSlotOverrides: ImageSlotOverridesMap;
};

export type RoomsPageData = {
  rooms: PublicRoom[];
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
  availabilityQueryError?: string;
};

export type BarSocialPageData = {
  barSocialArea: PublicDiningArea | null;
  barSocialConfig: BarSocialConfig;
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
};

export type GalleryPageData = {
  images: PublicGalleryImage[];
  imageSlotOverrides: ImageSlotOverridesMap;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categoryCounts: Partial<Record<GalleryCategory, number>>;
};

export type ReviewsPageData = {
  reviews: PublicTestimonial[];
  stats: PublicReviewStats;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type ContactPageData = {
  businessInfo: PublicBusinessInfo;
  socialLinks: PublicSocialLink[];
  imageSlotOverrides: ImageSlotOverridesMap;
};
