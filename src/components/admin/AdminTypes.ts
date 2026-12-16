import type {
  AdminRole,
  AvailabilityStatus,
  DietaryType,
  DiningAreaType,
  EnquiryStatus,
  GalleryCategory,
  ModerationStatus,
  PromotionType,
  SettingCategory,
  SocialPlatform,
  StorageProvider,
} from "@prisma/client";
import type {
  BarSocialConfig,
  HeroContentConfig,
  HomepageSectionsConfig,
  ImageSlotOverridesMap,
  OpeningHourEntry,
  SeoGlobalConfig,
} from "@/components/sections/public-types";

export type AdminSessionUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
};

export type ActionFieldErrors = Record<string, string>;

export type ActionErrorPayload = {
  code: string;
  message: string;
  fieldErrors?: ActionFieldErrors;
};

export type ActionResult<T> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: ActionErrorPayload };

export type AdminTabKey =
  | "overview"
  | "enquiries"
  | "menu"
  | "rooms"
  | "dining"
  | "gallery"
  | "reviews"
  | "promotions"
  | "settings"
  | "users";

export type AdminMetrics = {
  categoriesCount: number;
  menuItemsCount: number;
  diningAreasCount: number;
  roomsCount: number;
  galleryImagesCount: number;
  activePromotionsCount: number;
  pendingRoomEnquiries: number;
  pendingTableReservations: number;
  pendingTestimonials: number;
  pendingContactMessages: number;
  totalRoomEnquiries: number;
  totalTableReservations: number;
  totalApprovedTestimonials: number;
};

export type AdminMenuCategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  itemCount: number;
  updatedAt: string;
};

export type AdminMenuItemRow = {
  id: string;
  categoryId: string;
  categoryName: string;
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
  isAvailable: boolean;
  isOrderable: boolean;
  prepTimeMinutes: number | null;
  taxRateBps: number | null;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
};

export type AdminDiningAreaRow = {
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
  isActive: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
};

export type AdminRoomAvailabilityRow = {
  id: string;
  roomId: string;
  date: string;
  status: AvailabilityStatus;
  availableUnits: number | null;
  overridePriceInPaise: number | null;
  notes: string | null;
};

export type AdminRoomRow = {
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
  isBookableOnline: boolean;
  isFeatured: boolean;
  isActive: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  slotKey: string | null;
  displayOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
  availability: AdminRoomAvailabilityRow[];
};

export type AdminBookingEnquiryRow = {
  id: string;
  enquiryReference: string;
  roomId: string | null;
  roomName: string | null;
  guestName: string;
  guestEmail: string | null;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  adultsCount: number;
  childrenCount: number;
  roomsRequested: number;
  specialRequests: string | null;
  estimatedTotalInPaise: number | null;
  currency: string;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminTableReservationRow = {
  id: string;
  enquiryReference: string;
  diningAreaId: string | null;
  diningAreaName: string | null;
  guestName: string;
  guestEmail: string | null;
  guestPhone: string;
  reservationDate: string;
  preferredTimeSlot: string;
  partySize: number;
  occasion: string | null;
  specialRequests: string | null;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminContactMessageRow = {
  id: string;
  senderName: string;
  senderEmail: string | null;
  senderPhone: string | null;
  subject: string;
  message: string;
  enquiryTopic: string | null;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminGalleryImageRow = {
  id: string;
  title: string;
  caption: string | null;
  altText: string;
  category: GalleryCategory;
  slotKey: string | null;
  imageUrl: string;
  storageProvider: StorageProvider;
  storageKey: string | null;
  aspectRatio: string;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
  isPublished: boolean;
  displayOrder: number;
  uploadedByName: string | null;
  updatedAt: string;
};

export type AdminTestimonialRow = {
  id: string;
  guestName: string;
  guestLocation: string | null;
  visitContext: string | null;
  rating: number;
  title: string | null;
  comment: string;
  status: ModerationStatus;
  isFeatured: boolean;
  moderationNotes: string | null;
  moderatedByName: string | null;
  moderatedAt: string | null;
  createdAt: string;
};

export type AdminPromotionRow = {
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
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
  updatedAt: string;
};

export type AdminBusinessInfo = {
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

export type AdminSocialLinkRow = {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string | null;
  handle: string | null;
  isActive: boolean;
  displayOrder: number;
};

export type OrderingConfig = {
  onlineOrderingEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  currency: string;
};

export type OperationalFlagsConfig = {
  enquiriesRequireManualConfirmation: boolean;
  allowOnlineTableConfirmation: boolean;
  allowOnlineRoomConfirmation: boolean;
};

export type AdminWebsiteSettingRow = {
  id: string;
  key: string;
  category: SettingCategory;
  description: string | null;
  isPublic: boolean;
  adminOnly: boolean;
  updatedAt: string;
};

export type AdminSettingsSnapshot = {
  businessInfo: AdminBusinessInfo;
  socialLinks: AdminSocialLinkRow[];
  heroContent: HeroContentConfig;
  homepageSections: HomepageSectionsConfig;
  barSocialConfig: BarSocialConfig;
  imageSlotOverrides: ImageSlotOverridesMap;
  seoGlobal: SeoGlobalConfig | null;
  orderingConfig: OrderingConfig | null;
  operationalFlags: OperationalFlagsConfig | null;
  rawSettingsMeta: AdminWebsiteSettingRow[];
};

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UploadedMediaPayload = {
  url: string;
  storageProvider: StorageProvider;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
};

export type AdminDashboardSnapshot = {
  currentUser: AdminSessionUser;
  metrics: AdminMetrics;
  categories: AdminMenuCategoryRow[];
  menuItems: AdminMenuItemRow[];
  diningAreas: AdminDiningAreaRow[];
  rooms: AdminRoomRow[];
  bookingEnquiries: AdminBookingEnquiryRow[];
  tableReservations: AdminTableReservationRow[];
  contactMessages: AdminContactMessageRow[];
  galleryImages: AdminGalleryImageRow[];
  testimonials: AdminTestimonialRow[];
  promotions: AdminPromotionRow[];
  settings: AdminSettingsSnapshot;
  adminUsers: AdminUserRow[];
};
