import type { ImageSlotKey, ResolvedImageSlot } from "@/lib/image-slots";

export type AdminRole = "ADMIN" | "STAFF";
export type DietaryType = "VEG" | "NON_VEG" | "VEGAN" | "EGG";
export type DiningAreaType = "AC_DINING" | "INDOOR_DINING" | "COTTAGE_DINING" | "GARDEN_LAWN";
export type AvailabilityStatus = "AVAILABLE" | "BOOKED" | "BLOCKED" | "ENQUIRY_HOLD";
export type EnquiryStatus = "PENDING" | "CONTACTED" | "CONFIRMED" | "CANCELLED" | "RESOLVED";
export type GalleryCategory =
  | "FOOD"
  | "BIRYANI"
  | "RESTAURANT_INTERIORS"
  | "AC_DINING"
  | "COTTAGE_SEATING"
  | "GARDEN"
  | "LAWN"
  | "ROOMS"
  | "EXTERIOR";
export type ModerationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type PromotionType = "DINING" | "SEASONAL" | "STAY" | "EVENT" | "GENERAL";
export type SocialPlatform =
  | "INSTAGRAM"
  | "FACEBOOK"
  | "WHATSAPP"
  | "GOOGLE_MAPS"
  | "YOUTUBE"
  | "X"
  | "WEBSITE";

export type AdminTabKey =
  | "overview"
  | "menu"
  | "rooms"
  | "dining"
  | "enquiries"
  | "gallery"
  | "reviews"
  | "promotions"
  | "settings"
  | "users";

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

export interface AdminOverviewData {
  counts: {
    pendingRoomEnquiries: number;
    pendingTableReservations: number;
    pendingTestimonials: number;
    pendingContactMessages: number;
    totalMenuItems: number;
    totalRooms: number;
    totalDiningAreas: number;
    totalGalleryImages: number;
  };
  storageMode: "cloudinary" | "local";
  admin: AdminProfile;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MenuCategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  itemCount?: number;
  _count?: { items: number };
}

export interface MenuItemDTO {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number | null;
  priceNote: string | null;
  currency: string;
  imageUrl: string | null;
  imageSlotKey: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  isSpecialRecommendation: boolean;
  dietaryType: DietaryType;
  spiceLevel: string | null;
  tags: string[];
  prepTimeMinutes: number | null;
  isOrderableFuture: boolean;
  displayOrder: number;
  category?: {
    id: string;
    name: string;
    slug: string;
    isFeatured: boolean;
    isActive: boolean;
  };
}

export interface RoomDTO {
  id: string;
  name: string;
  roomNumber: string | null;
  slug: string;
  description: string;
  isAc: boolean;
  bedConfiguration: string;
  maxOccupancy: number | null;
  totalUnits: number | null;
  facilities: string[];
  photos: string[];
  imageSlotKey: string | null;
  pricePerNight: number | null;
  priceNote: string | null;
  isAvailable: boolean;
  availabilityNote: string | null;
  isFeatured: boolean;
  displayOrder: number;
}

export interface RoomAvailabilityRowDTO {
  id: string;
  roomId: string;
  date: string;
  status: AvailabilityStatus;
  unitsAvailable: number | null;
  notes: string | null;
}

export interface DiningAreaDTO {
  id: string;
  name: string;
  slug: string;
  areaType: DiningAreaType;
  description: string;
  capacity: number | null;
  seatingNotes: string | null;
  features: string[];
  imageUrl: string | null;
  imageSlotKey: string | null;
  isAc: boolean;
  isActive: boolean;
  displayOrder: number;
}

export interface RoomEnquiryDTO {
  id: string;
  referenceCode: string;
  roomId: string | null;
  guestName: string;
  contactNumber: string;
  guestEmail: string | null;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  specialRequirements: string | null;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByAdminId: string | null;
  sourceChannel: string;
  createdAt: string;
  updatedAt: string;
  room?: { id: string; name: string; slug: string } | null;
  handledByAdmin?: { id: string; name: string; email: string; role: AdminRole } | null;
}

export interface TableReservationDTO {
  id: string;
  referenceCode: string;
  diningAreaId: string | null;
  guestName: string;
  contactNumber: string;
  guestEmail: string | null;
  preferredDate: string;
  preferredTime: string;
  guestsCount: number;
  additionalRequests: string | null;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByAdminId: string | null;
  createdAt: string;
  updatedAt: string;
  diningArea?: { id: string; name: string; slug: string; areaType: DiningAreaType } | null;
  handledByAdmin?: { id: string; name: string; email: string; role: AdminRole } | null;
}

export interface ContactMessageDTO {
  id: string;
  referenceCode: string;
  senderName: string;
  contactNumber: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  status: EnquiryStatus;
  internalNotes: string | null;
  handledByAdminId: string | null;
  createdAt: string;
  updatedAt: string;
  handledByAdmin?: { id: string; name: string; email: string; role: AdminRole } | null;
}

export interface GalleryImageDTO {
  id: string;
  title: string;
  altText: string;
  caption: string | null;
  category: GalleryCategory;
  imageUrl: string;
  storageKey: string | null;
  imageSlotKey: string | null;
  aspectRatio: string;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialDTO {
  id: string;
  guestName: string;
  guestLocation: string | null;
  visitContext: string | null;
  rating: number | null;
  comment: string;
  status: ModerationStatus;
  isFeatured: boolean;
  moderatorNotes: string | null;
  moderatedByAdminId: string | null;
  moderatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PromotionDTO {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string;
  badgeText: string | null;
  promotionType: PromotionType;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  isFeatured: boolean;
  displayOrder: number;
}

export interface BusinessInfoDTO {
  id: string;
  name: string;
  tagline: string;
  storySummary: string;
  addressLine: string;
  locality: string;
  district: string;
  state: string;
  country: string;
  postalCode: string | null;
  phonePrimary: string | null;
  phoneSecondary: string | null;
  whatsappNumber: string | null;
  emailPublic: string | null;
  openingHoursSummary: string | null;
  googleMapsUrl: string | null;
  googleMapsEmbedUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  hasBarSpace: boolean;
  barNote: string | null;
}

export interface SocialLinkDTO {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  isActive: boolean;
  displayOrder: number;
}

export interface WebsiteSettingDTO {
  id: string;
  key: string;
  category: string;
  valueJson: unknown;
  description: string | null;
  isPublic: boolean;
}

export interface SettingsPayloadDTO {
  businessInfo: BusinessInfoDTO | null;
  socialLinks: SocialLinkDTO[];
  websiteSettings: WebsiteSettingDTO[];
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
}

export interface AdminUserDTO {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}
