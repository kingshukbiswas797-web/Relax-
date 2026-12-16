export type ImageSlotDefinition = {
  key: string;
  label: string;
  section: string;
  aspectRatio: "16:9" | "4:3" | "3:2" | "1:1";
  defaultUrl: string;
  defaultAlt: string;
};

export const IMAGE_SLOTS = {
  hero: {
    key: "hero",
    label: "Homepage Hero",
    section: "Home",
    aspectRatio: "16:9",
    defaultUrl: "/placeholders/hero.svg",
    defaultAlt: "Relax hospitality sanctuary in Tehatta, West Bengal",
  },
  exterior: {
    key: "exterior",
    label: "Property Exterior",
    section: "About & Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/exterior.svg",
    defaultAlt: "Relax exterior grounds and entrance in Tehatta",
  },
  interiors: {
    key: "interiors",
    label: "Main Interiors",
    section: "About & Dining",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/interiors.svg",
    defaultAlt: "Warm rustic interior dining room at Relax, Tehatta",
  },
  ac_dining_1: {
    key: "ac_dining_1",
    label: "AC Dining 1",
    section: "Dining Spaces",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/ac_dining.svg",
    defaultAlt: "AC Dining 1 hall at Relax, Tehatta",
  },
  ac_dining_2: {
    key: "ac_dining_2",
    label: "AC Dining 2",
    section: "Dining Spaces",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/ac_dining.svg",
    defaultAlt: "AC Dining 2 hall at Relax, Tehatta",
  },
  indoor_dining_3: {
    key: "indoor_dining_3",
    label: "Indoor Dining 3",
    section: "Dining Spaces",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/interiors.svg",
    defaultAlt: "Indoor Dining 3 hall at Relax, Tehatta",
  },
  cottage_dining: {
    key: "cottage_dining",
    label: "Cottage Dining",
    section: "Dining Spaces",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/cottage_dining.svg",
    defaultAlt: "Private rustic cottage dining at Relax, Tehatta",
  },
  garden_lawn: {
    key: "garden_lawn",
    label: "Garden & Lawn",
    section: "Dining Spaces",
    aspectRatio: "16:9",
    defaultUrl: "/placeholders/garden_lawn.svg",
    defaultAlt: "Open-air garden and lawn dining space at Relax, Tehatta",
  },
  signature_biryani: {
    key: "signature_biryani",
    label: "Signature Biryani",
    section: "Kitchen Spotlight",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/signature_biryani.svg",
    defaultAlt: "Relax Signature Dum Biryani in Tehatta",
  },
  category_indian: {
    key: "category_indian",
    label: "Category: Indian",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/food_categories.svg",
    defaultAlt: "Indian curries and regional classics at Relax",
  },
  category_tandoor: {
    key: "category_tandoor",
    label: "Category: Tandoor",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/food_categories.svg",
    defaultAlt: "Clay-oven tandoor grills and breads at Relax",
  },
  category_chinese: {
    key: "category_chinese",
    label: "Category: Chinese",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/food_categories.svg",
    defaultAlt: "Wok-tossed Indo-Chinese dishes at Relax",
  },
  category_pizza: {
    key: "category_pizza",
    label: "Category: Pizza",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/food_categories.svg",
    defaultAlt: "Oven-baked pizzas at Relax",
  },
  category_burgers: {
    key: "category_burgers",
    label: "Category: Burgers",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/food_categories.svg",
    defaultAlt: "Toasted gourmet burgers at Relax",
  },
  category_biryani: {
    key: "category_biryani",
    label: "Category: Biryani",
    section: "Menu",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/signature_biryani.svg",
    defaultAlt: "Signature dum biryani selection at Relax",
  },
  guest_rooms: {
    key: "guest_rooms",
    label: "Guest Rooms & Stays",
    section: "Accommodation",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/rooms.svg",
    defaultAlt: "Family AC guest rooms at Relax, Tehatta",
  },
  bar_social: {
    key: "bar_social",
    label: "Bar & Social Space",
    section: "Bar & Social",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/bar_social.svg",
    defaultAlt: "Bar and social lounge space at Relax, Tehatta",
  },
  gallery_exterior: {
    key: "gallery_exterior",
    label: "Gallery: Exterior",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/exterior.svg",
    defaultAlt: "Relax Tehatta exterior gallery image",
  },
  gallery_interiors: {
    key: "gallery_interiors",
    label: "Gallery: Interiors",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/interiors.svg",
    defaultAlt: "Relax Tehatta interiors gallery image",
  },
  gallery_ac_dining: {
    key: "gallery_ac_dining",
    label: "Gallery: AC Dining",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/ac_dining.svg",
    defaultAlt: "Relax Tehatta AC dining gallery image",
  },
  gallery_cottage_dining: {
    key: "gallery_cottage_dining",
    label: "Gallery: Cottage Dining",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/cottage_dining.svg",
    defaultAlt: "Relax Tehatta cottage dining gallery image",
  },
  gallery_garden_lawn: {
    key: "gallery_garden_lawn",
    label: "Gallery: Garden & Lawn",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/garden_lawn.svg",
    defaultAlt: "Relax Tehatta garden and lawn gallery image",
  },
  gallery_signature_dishes: {
    key: "gallery_signature_dishes",
    label: "Gallery: Signature Dishes",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/signature_biryani.svg",
    defaultAlt: "Relax Tehatta signature dishes gallery image",
  },
  gallery_guest_rooms: {
    key: "gallery_guest_rooms",
    label: "Gallery: Guest Rooms",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/rooms.svg",
    defaultAlt: "Relax Tehatta guest rooms gallery image",
  },
  gallery_bar_social: {
    key: "gallery_bar_social",
    label: "Gallery: Bar & Social",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/bar_social.svg",
    defaultAlt: "Relax Tehatta bar and social space gallery image",
  },
  gallery_events_ambience: {
    key: "gallery_events_ambience",
    label: "Gallery: Events & Ambience",
    section: "Gallery",
    aspectRatio: "4:3",
    defaultUrl: "/placeholders/gallery.svg",
    defaultAlt: "Relax Tehatta events and evening ambience gallery image",
  },
} as const satisfies Record<string, ImageSlotDefinition>;

export type ImageSlotKey = keyof typeof IMAGE_SLOTS;

export const IMAGE_SLOT_LIST: ImageSlotDefinition[] = Object.values(IMAGE_SLOTS);

export function isValidImageSlotKey(key: string): key is ImageSlotKey {
  return Object.prototype.hasOwnProperty.call(IMAGE_SLOTS, key);
}

export function getImageSlot(key: string): ImageSlotDefinition | null {
  if (!isValidImageSlotKey(key)) return null;
  return IMAGE_SLOTS[key];
}

export type SlotMediaOverride = {
  url?: string | null;
  alt?: string | null;
};

function isPlaceholderUrl(url: string): boolean {
  return url.startsWith("/placeholders/");
}

export function resolveSlotMedia(
  slotKey: string,
  overrides?: Record<string, SlotMediaOverride | undefined> | null,
  explicitUrl?: string | null,
  explicitAlt?: string | null
): { url: string; alt: string; aspectRatio: ImageSlotDefinition["aspectRatio"] } {
  const def = getImageSlot(slotKey) ?? IMAGE_SLOTS.interiors;
  const override = overrides?.[slotKey];

  const cleanExplicitUrl = explicitUrl?.trim() || "";
  const cleanOverrideUrl = override?.url?.trim() || "";
  const cleanExplicitAlt = explicitAlt?.trim() || "";
  const cleanOverrideAlt = override?.alt?.trim() || "";

  const hasCustomExplicitUrl =
    cleanExplicitUrl.length > 0 && !isPlaceholderUrl(cleanExplicitUrl);

  let url: string;
  let alt: string;

  if (hasCustomExplicitUrl) {
    url = cleanExplicitUrl;
    alt = cleanExplicitAlt || cleanOverrideAlt || def.defaultAlt;
  } else if (cleanOverrideUrl.length > 0) {
    url = cleanOverrideUrl;
    alt = cleanOverrideAlt || cleanExplicitAlt || def.defaultAlt;
  } else {
    url = cleanExplicitUrl || def.defaultUrl;
    alt = cleanExplicitAlt || cleanOverrideAlt || def.defaultAlt;
  }

  return {
    url,
    alt,
    aspectRatio: def.aspectRatio,
  };
}
