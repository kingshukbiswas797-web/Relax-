import { z } from "zod";
import { slugify } from "../sanitize";
import {
  adminEnquiryUpdateSchema,
  enquiryStatusSchema,
  nullableDate,
  nullableInt,
  optionalEmailSchema,
  paginationQuerySchema,
  phoneOptionalSchema,
  safeUrlOptionalSchema,
  safeUrlRequiredSchema,
  sanitizedMultiline,
  sanitizedOptionalMultiline,
  sanitizedOptionalText,
  sanitizedText,
} from "./common";

export const GALLERY_CATEGORIES = [
  "FOOD",
  "BIRYANI",
  "RESTAURANT_INTERIORS",
  "AC_DINING",
  "COTTAGE_SEATING",
  "GARDEN",
  "LAWN",
  "ROOMS",
  "EXTERIOR",
] as const;

export const galleryCategorySchema = z.enum(GALLERY_CATEGORIES);

export const galleryCreateSchema = z.object({
  title: sanitizedText(2, 120, "Title"),
  altText: sanitizedText(2, 200, "Alt text"),
  caption: sanitizedOptionalText(300).default(null),
  category: galleryCategorySchema,
  imageUrl: safeUrlRequiredSchema,
  storageKey: sanitizedOptionalText(200).default(null),
  imageSlotKey: sanitizedOptionalText(40).default(null),
  aspectRatio: sanitizedText(3, 20, "Aspect ratio").default("4:3"),
  width: nullableInt(1, 20000).default(null),
  height: nullableInt(1, 20000).default(null),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const galleryUpdateSchema = z.object({
  title: sanitizedText(2, 120, "Title").optional(),
  altText: sanitizedText(2, 200, "Alt text").optional(),
  caption: sanitizedOptionalText(300),
  category: galleryCategorySchema.optional(),
  imageUrl: safeUrlRequiredSchema.optional(),
  storageKey: sanitizedOptionalText(200),
  imageSlotKey: sanitizedOptionalText(40),
  aspectRatio: sanitizedText(3, 20, "Aspect ratio").optional(),
  width: nullableInt(1, 20000),
  height: nullableInt(1, 20000),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const galleryQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(24),
  category: galleryCategorySchema.optional(),
  featured: z.enum(["true", "false"]).optional(),
  includeInactive: z.enum(["true", "false"]).optional(),
});

export const MODERATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export const moderationStatusSchema = z.enum(MODERATION_STATUSES);

export const testimonialCreateSchema = z.object({
  guestName: sanitizedText(2, 100, "Your name"),
  guestLocation: sanitizedOptionalText(100).default(null),
  visitContext: sanitizedOptionalText(120).default(null),
  rating: nullableInt(1, 5).default(null),
  comment: sanitizedMultiline(10, 1500, "Review comment"),
});

export const testimonialModerateSchema = z.object({
  status: moderationStatusSchema.optional(),
  isFeatured: z.boolean().optional(),
  moderatorNotes: sanitizedOptionalMultiline(1000),
});

export const testimonialQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(12),
  scope: z.enum(["public", "all"]).optional(),
  status: moderationStatusSchema.optional(),
  featured: z.enum(["true", "false"]).optional(),
});

export const PROMOTION_TYPES = ["DINING", "SEASONAL", "STAY", "EVENT", "GENERAL"] as const;
export const promotionTypeSchema = z.enum(PROMOTION_TYPES);

export const promotionCreateSchema = z.object({
  title: sanitizedText(2, 120, "Promotion title"),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  subtitle: sanitizedOptionalText(200).default(null),
  description: sanitizedMultiline(10, 1500, "Description"),
  badgeText: sanitizedOptionalText(40).default(null),
  promotionType: promotionTypeSchema.default("GENERAL"),
  imageUrl: safeUrlOptionalSchema.default(null),
  ctaLabel: sanitizedOptionalText(60).default(null),
  ctaHref: safeUrlOptionalSchema.default(null),
  startsAt: nullableDate.default(null),
  endsAt: nullableDate.default(null),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const promotionUpdateSchema = z.object({
  title: sanitizedText(2, 120, "Promotion title").optional(),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  subtitle: sanitizedOptionalText(200),
  description: sanitizedMultiline(10, 1500, "Description").optional(),
  badgeText: sanitizedOptionalText(40),
  promotionType: promotionTypeSchema.optional(),
  imageUrl: safeUrlOptionalSchema,
  ctaLabel: sanitizedOptionalText(60),
  ctaHref: safeUrlOptionalSchema,
  startsAt: nullableDate,
  endsAt: nullableDate,
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const promotionQuerySchema = paginationQuerySchema.extend({
  includeInactive: z.enum(["true", "false"]).optional(),
});

export const contactCreateSchema = z
  .object({
    senderName: sanitizedText(2, 120, "Your name"),
    contactNumber: phoneOptionalSchema.default(null),
    email: optionalEmailSchema.default(null),
    subject: sanitizedOptionalText(160).default(null),
    message: sanitizedMultiline(10, 2000, "Message"),
  })
  .refine((data) => Boolean(data.contactNumber || data.email), {
    message: "Please provide at least a phone number or an email address",
    path: ["contactNumber"],
  });

export const contactQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: enquiryStatusSchema.optional(),
});

export const contactUpdateSchema = adminEnquiryUpdateSchema;
