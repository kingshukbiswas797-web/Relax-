import { SocialPlatform } from "@prisma/client";
import { z } from "zod";
import { isValidImageSlotKey } from "@/lib/image-slots";
import {
  nullableEmailSchema,
  nullablePhoneSchema,
  nullableSanitizedString,
  optionalSafeUrlInputSchema,
  sanitizedString,
  sanitizedStringArraySchema,
} from "@/lib/validators/common";

export const openingHourEntrySchema = z.object({
  label: sanitizedString({ min: 1, max: 80 }),
  hours: sanitizedString({ min: 1, max: 120 }),
  isClosed: z.boolean().default(false),
});

export const updateBusinessInfoSchema = z
  .object({
    businessName: sanitizedString({ min: 1, max: 120 }).optional(),
    tagline: nullableSanitizedString({ max: 200 }).optional(),
    shortIntro: nullableSanitizedString({ max: 800, multiline: true }).optional(),
    aboutStory: nullableSanitizedString({ max: 4000, multiline: true }).optional(),
    addressLine: nullableSanitizedString({ max: 240 }).optional(),
    locality: sanitizedString({ min: 1, max: 100 }).optional(),
    district: sanitizedString({ min: 1, max: 100 }).optional(),
    state: sanitizedString({ min: 1, max: 100 }).optional(),
    country: sanitizedString({ min: 1, max: 100 }).optional(),
    postalCode: nullableSanitizedString({ max: 20 }).optional(),
    primaryPhone: nullablePhoneSchema.optional(),
    secondaryPhone: nullablePhoneSchema.optional(),
    whatsappNumber: nullablePhoneSchema.optional(),
    publicEmail: nullableEmailSchema.optional(),
    googleMapsUrl: optionalSafeUrlInputSchema.optional(),
    googleMapsEmbedUrl: optionalSafeUrlInputSchema.optional(),
    latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
    longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
    openingHours: z.array(openingHourEntrySchema).max(14).optional(),
    barSocialSummary: nullableSanitizedString({ max: 1200, multiline: true }).optional(),
    barSocialDisclaimer: nullableSanitizedString({ max: 600, multiline: true }).optional(),
    checkInTime: nullableSanitizedString({ max: 60 }).optional(),
    checkOutTime: nullableSanitizedString({ max: 60 }).optional(),
  })
  .strict();

export const socialLinkUpdateItemSchema = z
  .object({
    id: sanitizedString({ min: 1, max: 128 }).optional(),
    platform: z.nativeEnum(SocialPlatform),
    label: sanitizedString({ min: 1, max: 80 }),
    url: optionalSafeUrlInputSchema.optional(),
    handle: nullableSanitizedString({ max: 120 }).optional(),
    isActive: z.boolean().default(false),
    displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
  })
  .strict();

// --- Strict WebsiteSettings allowlist & per-key schemas ---

export const ALLOWED_WEBSITE_SETTING_KEYS = [
  "hero_content",
  "homepage_sections",
  "bar_social_config",
  "image_slots",
  "seo_global",
  "ordering_config",
  "operational_flags",
] as const;

export type WebsiteSettingKey = (typeof ALLOWED_WEBSITE_SETTING_KEYS)[number];

export const ADMIN_ONLY_SETTING_KEYS = new Set<WebsiteSettingKey>([
  "seo_global",
  "ordering_config",
  "operational_flags",
]);

export function isAllowedWebsiteSettingKey(key: string): key is WebsiteSettingKey {
  return (ALLOWED_WEBSITE_SETTING_KEYS as readonly string[]).includes(key);
}

export function isAdminOnlySettingKey(key: WebsiteSettingKey): boolean {
  return ADMIN_ONLY_SETTING_KEYS.has(key);
}

const heroContentSchema = z
  .object({
    eyebrow: sanitizedString({ min: 1, max: 120 }),
    headline: sanitizedString({ min: 2, max: 220 }),
    subheadline: sanitizedString({ min: 2, max: 500, multiline: true }),
    primaryCtaLabel: sanitizedString({ min: 1, max: 60 }),
    primaryCtaHref: optionalSafeUrlInputSchema,
    secondaryCtaLabel: sanitizedString({ min: 1, max: 60 }),
    secondaryCtaHref: optionalSafeUrlInputSchema,
  })
  .strict();

const homepageSectionsSchema = z
  .object({
    biryaniSpotlightTitle: sanitizedString({ min: 1, max: 140 }),
    biryaniSpotlightSubtitle: sanitizedString({ min: 1, max: 400 }),
    diningSectionTitle: sanitizedString({ min: 1, max: 140 }),
    diningSectionSubtitle: sanitizedString({ min: 1, max: 400 }),
    roomsSectionTitle: sanitizedString({ min: 1, max: 140 }),
    roomsSectionSubtitle: sanitizedString({ min: 1, max: 400 }),
    showPromotionsStrip: z.boolean(),
    showReviewsSection: z.boolean(),
  })
  .strict();

const barSocialConfigSchema = z
  .object({
    headline: sanitizedString({ min: 1, max: 140 }),
    subheading: sanitizedString({ min: 1, max: 220 }),
    overview: sanitizedString({ min: 1, max: 1500, multiline: true }),
    highlights: sanitizedStringArraySchema,
    note: nullableSanitizedString({ max: 600, multiline: true }).optional(),
  })
  .strict();

const imageSlotValueEntrySchema = z
  .object({
    url: optionalSafeUrlInputSchema.optional(),
    alt: nullableSanitizedString({ max: 240 }).optional(),
  })
  .strict();

const imageSlotsSettingSchema = z
  .record(z.string(), imageSlotValueEntrySchema)
  .refine(
    (record) => Object.keys(record).every((slotKey) => isValidImageSlotKey(slotKey)),
    "Contains unknown image slot key"
  );

const seoGlobalSchema = z
  .object({
    siteTitle: sanitizedString({ min: 2, max: 160 }),
    titleTemplate: sanitizedString({ min: 2, max: 100 }),
    defaultDescription: sanitizedString({ min: 2, max: 320 }),
  })
  .strict();

const orderingConfigSchema = z
  .object({
    onlineOrderingEnabled: z.boolean(),
    onlinePaymentsEnabled: z.boolean(),
    currency: sanitizedString({ min: 3, max: 3 }).default("INR"),
  })
  .strict();

const operationalFlagsSchema = z
  .object({
    enquiriesRequireManualConfirmation: z.boolean(),
    allowOnlineTableConfirmation: z.boolean(),
    allowOnlineRoomConfirmation: z.boolean(),
  })
  .strict();

export const WEBSITE_SETTING_VALUE_SCHEMAS: Record<WebsiteSettingKey, z.ZodTypeAny> = {
  hero_content: heroContentSchema,
  homepage_sections: homepageSectionsSchema,
  bar_social_config: barSocialConfigSchema,
  image_slots: imageSlotsSettingSchema,
  seo_global: seoGlobalSchema,
  ordering_config: orderingConfigSchema,
  operational_flags: operationalFlagsSchema,
};

export function parseWebsiteSettingValue<K extends WebsiteSettingKey>(
  key: K,
  value: unknown
) {
  return WEBSITE_SETTING_VALUE_SCHEMAS[key].parse(value);
}

export const websiteSettingEntrySchema = z
  .object({
    key: sanitizedString({ min: 1, max: 80 }),
    value: z.unknown(),
  })
  .strict();

export const patchSettingsPayloadSchema = z
  .object({
    businessInfo: updateBusinessInfoSchema.optional(),
    socialLinks: z.array(socialLinkUpdateItemSchema).max(20).optional(),
    websiteSettings: z.array(websiteSettingEntrySchema).max(20).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.businessInfo !== undefined ||
      data.socialLinks !== undefined ||
      (data.websiteSettings !== undefined && data.websiteSettings.length > 0),
    "At least one settings section must be provided"
  );
