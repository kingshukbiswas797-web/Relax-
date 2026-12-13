import {
  isValidImageSlotKey,
  type ImageSlotKey,
} from "@/lib/image-slots";

export type DietaryTypeValue = "VEG" | "NON_VEG" | "VEGAN" | "EGG";
export type DiningAreaTypeValue =
  | "AC_DINING"
  | "INDOOR_DINING"
  | "COTTAGE_DINING"
  | "GARDEN_LAWN";

export interface PublicBusinessInfo {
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
  hasBarSpace: boolean;
  barNote: string | null;
}

export interface HomepageSectionsCopy {
  heroTitle: string;
  heroSubtitle: string;
  biryaniSpotlightTitle: string;
  biryaniSpotlightSubtitle: string;
  diningSectionTitle: string;
  diningSectionSubtitle: string;
  roomsSectionTitle: string;
  roomsSectionSubtitle: string;
}

export interface BarSocialCopy {
  headline: string;
  description: string;
  highlights: string[];
  timingsNote: string;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isFeatured: boolean;
  itemCount: number;
}

export interface PublicMenuItem {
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
  dietaryType: DietaryTypeValue;
  spiceLevel: string | null;
  tags: string[];
  displayOrder: number;
  category: {
    id: string;
    name: string;
    slug: string;
    isFeatured: boolean;
  };
}

export interface PublicDiningArea {
  id: string;
  name: string;
  slug: string;
  areaType: DiningAreaTypeValue;
  description: string;
  capacity: number | null;
  seatingNotes: string | null;
  features: string[];
  imageUrl: string | null;
  imageSlotKey: string | null;
  isAc: boolean;
  displayOrder: number;
}

export interface PublicRoom {
  id: string;
  name: string;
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
  availabilityNote: string | null;
  isFeatured: boolean;
}

export interface PublicGalleryItem {
  id: string;
  title: string;
  altText: string;
  caption: string | null;
  category: string;
  imageUrl: string;
  imageSlotKey: string | null;
  aspectRatio: string;
  isFeatured: boolean;
}

export interface PublicTestimonial {
  id: string;
  guestName: string;
  guestLocation: string | null;
  visitContext: string | null;
  rating: number | null;
  comment: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface PublicPromotion {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string;
  badgeText: string | null;
  promotionType: string;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
}

export const FALLBACK_BUSINESS_INFO: PublicBusinessInfo = {
  name: "Relax",
  tagline: "Dining, Cottages, Garden & Family Stays in Tehatta",
  storySummary:
    "Relax brings together slow-cooked culinary traditions, five distinct dining spaces—from climate-controlled AC halls to private cottages and an open lawn—and comfortable family AC accommodation in Tehatta, Nadia, West Bengal.",
  addressLine: "Tehatta, Nadia, West Bengal (Exact landmark editable in CMS)",
  locality: "Tehatta",
  district: "Nadia",
  state: "West Bengal",
  country: "India",
  postalCode: null,
  phonePrimary: null,
  phoneSecondary: null,
  whatsappNumber: null,
  emailPublic: null,
  openingHoursSummary: null,
  googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
  googleMapsEmbedUrl: null,
  hasBarSpace: true,
  barNote:
    "An inviting evening lounge and social dining space at Relax, Tehatta. Offerings and timings can be configured in the CMS.",
};

export const FALLBACK_HOMEPAGE_SECTIONS: HomepageSectionsCopy = {
  heroTitle: "Unhurried Hospitality in the Heart of Tehatta",
  heroSubtitle:
    "Signature dum biryani, five thoughtful dining settings, an evening social lounge, and calm family AC stays under one roof.",
  biryaniSpotlightTitle: "Slow-Cooked Dum Biryani, Crafted Daily",
  biryaniSpotlightSubtitle:
    "Fragrant aged basmati, balanced spices, and patient dum cooking form the heart of our kitchen.",
  diningSectionTitle: "Five Ways to Dine at Relax",
  diningSectionSubtitle:
    "Choose climate-controlled AC dining halls, airy indoor seating, private rustic cottages, or the open garden lawn.",
  roomsSectionTitle: "Family AC Accommodation",
  roomsSectionSubtitle:
    "Restful air-conditioned rooms in Tehatta with enquiry-based booking confirmed directly by our staff.",
};

export const FALLBACK_BAR_SOCIAL: BarSocialCopy = {
  headline: "An Inviting Evening Lounge & Social Dining Space",
  description:
    "Designed for unhurried conversation, comfortable seating, and warm evening lighting—our social dining lounge complements the restaurant and garden spaces at Relax.",
  highlights: [
    "Comfortable lounge and table seating",
    "Warm, relaxed evening atmosphere",
    "Full access to our kitchen and tandoor menu",
  ],
  timingsNote:
    "Evening lounge timings and offerings can be updated by Relax staff in the CMS.",
};

export function formatMenuPrice(
  price: number | null,
  priceNote: string | null,
  currency = "INR"
): string {
  if (price !== null && Number.isFinite(price)) {
    const formatted = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: price % 1 === 0 ? 0 : 2,
    }).format(price);
    return currency === "INR" ? `₹${formatted}` : `${currency} ${formatted}`;
  }
  return priceNote && priceNote.trim()
    ? priceNote.trim()
    : "Price available on request";
}

export function formatRoomTariff(
  pricePerNight: number | null,
  priceNote: string | null
): string {
  if (pricePerNight !== null && Number.isFinite(pricePerNight)) {
    const formatted = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: pricePerNight % 1 === 0 ? 0 : 2,
    }).format(pricePerNight);
    return `₹${formatted} per night`;
  }
  return priceNote && priceNote.trim()
    ? priceNote.trim()
    : "Tariff available on enquiry";
}

export function resolveDiningSlotKey(area: {
  areaType: string;
  imageSlotKey: string | null;
}): ImageSlotKey {
  if (area.imageSlotKey && isValidImageSlotKey(area.imageSlotKey)) {
    return area.imageSlotKey;
  }
  switch (area.areaType) {
    case "AC_DINING":
      return "ac_dining";
    case "COTTAGE_DINING":
      return "cottage_dining";
    case "GARDEN_LAWN":
      return "garden_lawn";
    case "INDOOR_DINING":
    default:
      return "interiors";
  }
}
