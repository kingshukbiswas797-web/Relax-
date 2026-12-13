import { z } from "zod";
import {
  nullableNumber,
  optionalEmailSchema,
  phoneOptionalSchema,
  safeUrlOptionalSchema,
  safeUrlRequiredSchema,
  sanitizedMultiline,
  sanitizedOptionalMultiline,
  sanitizedOptionalText,
  sanitizedText,
} from "./common";

export const STAFF_EDITABLE_SETTING_KEYS = [
  "homepage.sections",
  "bar_social.content",
  "images.slots",
] as const;

export const SOCIAL_PLATFORMS = [
  "INSTAGRAM",
  "FACEBOOK",
  "WHATSAPP",
  "GOOGLE_MAPS",
  "YOUTUBE",
  "X",
  "WEBSITE",
] as const;

export const socialPlatformSchema = z.enum(SOCIAL_PLATFORMS);

export const businessInfoPatchSchema = z.object({
  name: sanitizedText(1, 120, "Business name").optional(),
  tagline: sanitizedText(2, 200, "Tagline").optional(),
  storySummary: sanitizedMultiline(10, 3000, "Story summary").optional(),
  addressLine: sanitizedText(2, 300, "Address line").optional(),
  locality: sanitizedText(2, 100, "Locality").optional(),
  district: sanitizedText(2, 100, "District").optional(),
  state: sanitizedText(2, 100, "State").optional(),
  country: sanitizedText(2, 100, "Country").optional(),
  postalCode: sanitizedOptionalText(20),
  phonePrimary: phoneOptionalSchema,
  phoneSecondary: phoneOptionalSchema,
  whatsappNumber: phoneOptionalSchema,
  emailPublic: optionalEmailSchema,
  openingHoursSummary: sanitizedOptionalText(300),
  openingHoursJson: z.unknown().nullable().optional(),
  googleMapsUrl: safeUrlOptionalSchema,
  googleMapsEmbedUrl: safeUrlOptionalSchema,
  latitude: nullableNumber(-90, 90),
  longitude: nullableNumber(-180, 180),
  hasBarSpace: z.boolean().optional(),
  barNote: sanitizedOptionalMultiline(1500),
});

export const socialLinkPatchItemSchema = z.object({
  id: z.string().trim().min(1).optional(),
  platform: socialPlatformSchema,
  label: sanitizedText(1, 80, "Social link label"),
  url: safeUrlRequiredSchema,
  isActive: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional().default(0),
  _delete: z.boolean().optional().default(false),
});

export const websiteSettingPatchItemSchema = z.object({
  key: sanitizedText(2, 100, "Setting key"),
  category: sanitizedText(2, 60, "Setting category").optional().default("content"),
  valueJson: z.unknown(),
  description: sanitizedOptionalText(300),
  isPublic: z.boolean().optional().default(true),
});

export const settingsPatchSchema = z
  .object({
    businessInfo: businessInfoPatchSchema.optional(),
    socialLinks: z.array(socialLinkPatchItemSchema).max(20).optional(),
    websiteSettings: z.array(websiteSettingPatchItemSchema).max(30).optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.businessInfo ||
          (data.socialLinks && data.socialLinks.length > 0) ||
          (data.websiteSettings && data.websiteSettings.length > 0)
      ),
    {
      message: "At least one settings section must be provided",
    }
  );
