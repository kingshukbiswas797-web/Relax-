export const IMAGE_SLOT_KEYS = [
  "hero",
  "exterior",
  "interiors",
  "ac_dining",
  "cottage_dining",
  "garden_lawn",
  "signature_biryani",
  "food_categories",
  "rooms",
  "gallery",
  "bar_social",
] as const;

export type ImageSlotKey = (typeof IMAGE_SLOT_KEYS)[number];

export interface ImageSlotDefinition {
  key: ImageSlotKey;
  label: string;
  aspectRatio: "16:9" | "4:3" | "16:10" | "1:1";
  usage: string;
  defaultUrl: string;
}

export interface ResolvedImageSlot extends ImageSlotDefinition {
  imageUrl: string;
  altText: string;
  isPlaceholder: boolean;
}

export const IMAGE_SLOTS: Record<ImageSlotKey, ImageSlotDefinition> = {
  hero: {
    key: "hero",
    label: "Homepage Hero Banner",
    aspectRatio: "16:9",
    usage: "Homepage hero banner",
    defaultUrl: "/placeholders/hero.svg",
  },
  exterior: {
    key: "exterior",
    label: "Property Exterior",
    aspectRatio: "4:3",
    usage: "About & Gallery exterior",
    defaultUrl: "/placeholders/exterior.svg",
  },
  interiors: {
    key: "interiors",
    label: "Indoor Dining 3 & Interiors",
    aspectRatio: "4:3",
    usage: "Indoor Dining 3 & Interiors",
    defaultUrl: "/placeholders/interiors.svg",
  },
  ac_dining: {
    key: "ac_dining",
    label: "AC Dining 1 & 2",
    aspectRatio: "4:3",
    usage: "AC Dining 1 & 2",
    defaultUrl: "/placeholders/ac_dining.svg",
  },
  cottage_dining: {
    key: "cottage_dining",
    label: "Cottage Dining & Seating",
    aspectRatio: "4:3",
    usage: "Cottage Dining & seating",
    defaultUrl: "/placeholders/cottage_dining.svg",
  },
  garden_lawn: {
    key: "garden_lawn",
    label: "Garden & Lawn",
    aspectRatio: "16:10",
    usage: "Garden & Lawn dining and outdoor gatherings",
    defaultUrl: "/placeholders/garden_lawn.svg",
  },
  signature_biryani: {
    key: "signature_biryani",
    label: "Signature Biryani Spotlight",
    aspectRatio: "4:3",
    usage: "Biryani spotlight (Home & Menu)",
    defaultUrl: "/placeholders/signature_biryani.svg",
  },
  food_categories: {
    key: "food_categories",
    label: "Restaurant Menu Categories",
    aspectRatio: "4:3",
    usage: "Restaurant menu categories",
    defaultUrl: "/placeholders/food_categories.svg",
  },
  rooms: {
    key: "rooms",
    label: "Family AC Rooms",
    aspectRatio: "4:3",
    usage: "Family AC Rooms",
    defaultUrl: "/placeholders/rooms.svg",
  },
  gallery: {
    key: "gallery",
    label: "Gallery Cover",
    aspectRatio: "4:3",
    usage: "Gallery fallback / cover",
    defaultUrl: "/placeholders/gallery.svg",
  },
  bar_social: {
    key: "bar_social",
    label: "Bar & Social Space",
    aspectRatio: "16:10",
    usage: "Bar & Social Space",
    defaultUrl: "/placeholders/bar_social.svg",
  },
};

export function isValidImageSlotKey(value: string): value is ImageSlotKey {
  return (IMAGE_SLOT_KEYS as readonly string[]).includes(value);
}

export function getDefaultImageSlotsSetting(): Record<
  ImageSlotKey,
  { imageUrl: string; altText: string }
> {
  const result = {} as Record<ImageSlotKey, { imageUrl: string; altText: string }>;
  for (const key of IMAGE_SLOT_KEYS) {
    const def = IMAGE_SLOTS[key];
    result[key] = {
      imageUrl: def.defaultUrl,
      altText: `${def.label} — Relax, Tehatta`,
    };
  }
  return result;
}

export function resolveImageSlots(
  storedJson: unknown
): Record<ImageSlotKey, ResolvedImageSlot> {
  const input =
    storedJson && typeof storedJson === "object" && !Array.isArray(storedJson)
      ? (storedJson as Record<string, unknown>)
      : {};

  const resolved = {} as Record<ImageSlotKey, ResolvedImageSlot>;

  for (const key of IMAGE_SLOT_KEYS) {
    const def = IMAGE_SLOTS[key];
    const entry = input[key];
    let imageUrl = def.defaultUrl;
    let altText = `${def.label} — Relax, Tehatta`;

    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const rec = entry as Record<string, unknown>;
      if (typeof rec.imageUrl === "string" && rec.imageUrl.trim()) {
        imageUrl = rec.imageUrl.trim();
      }
      if (typeof rec.altText === "string" && rec.altText.trim()) {
        altText = rec.altText.trim();
      }
    }

    resolved[key] = {
      ...def,
      imageUrl,
      altText,
      isPlaceholder: imageUrl.startsWith("/placeholders/"),
    };
  }

  return resolved;
}
