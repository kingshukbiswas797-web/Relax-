import {
  EnquiryStatus,
  GalleryCategory,
  ModerationStatus,
  PromotionType,
  StorageProvider,
} from "@prisma/client";
import { z } from "zod";
import {
  nullableEmailSchema,
  nullablePhoneSchema,
  nullableSanitizedString,
  optionalBooleanQuerySchema,
  optionalSafeUrlInputSchema,
  paginationQuerySchema,
  safeUrlSchema,
  sanitizedString,
  slugSchema,
} from "@/lib/validators/common";

// --- Gallery ---

export const createGalleryImageSchema = z.object({
  title: sanitizedString({ min: 2, max: 140 }),
  caption: nullableSanitizedString({ max: 400 }).optional(),
  altText: sanitizedString({ min: 2, max: 240 }),
  category: z.nativeEnum(GalleryCategory),
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  imageUrl: safeUrlSchema,
  storageProvider: z.nativeEnum(StorageProvider).default(StorageProvider.LOCAL),
  storageKey: nullableSanitizedString({ max: 255 }).optional(),
  aspectRatio: sanitizedString({ min: 3, max: 16 }).default("4:3"),
  width: z.coerce.number().int().min(1).max(10000).nullable().optional(),
  height: z.coerce.number().int().min(1).max(10000).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const updateGalleryImageSchema = createGalleryImageSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const galleryQuerySchema = paginationQuerySchema.extend({
  category: z.nativeEnum(GalleryCategory).optional(),
  featured: optionalBooleanQuerySchema,
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  includeUnpublished: optionalBooleanQuerySchema,
});

// --- Testimonials ---

export const createTestimonialSchema = z.object({
  guestName: sanitizedString({ min: 2, max: 100 }),
  guestLocation: nullableSanitizedString({ max: 120 }).optional(),
  visitContext: nullableSanitizedString({ max: 120 }).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  title: nullableSanitizedString({ max: 140 }).optional(),
  comment: sanitizedString({ min: 10, max: 1500, multiline: true }),
});

export const moderateTestimonialSchema = z
  .object({
    status: z.nativeEnum(ModerationStatus).optional(),
    isFeatured: z.boolean().optional(),
    moderationNotes: nullableSanitizedString({ max: 1000, multiline: true }).optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.isFeatured !== undefined ||
      data.moderationNotes !== undefined,
    "At least one moderation field must be provided"
  );

export const testimonialQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "ALL"]).optional(),
  featured: optionalBooleanQuerySchema,
});

// --- Promotions ---

const optionalIsoDateTimeSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val, ctx) => {
    if (val === null || val === undefined || val === "") return null;
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Must be a valid ISO date/time",
      });
      return z.NEVER;
    }
    return d;
  });

export const createPromotionSchema = z.object({
  title: sanitizedString({ min: 2, max: 160 }),
  slug: slugSchema.optional(),
  badgeText: nullableSanitizedString({ max: 60 }).optional(),
  summary: sanitizedString({ min: 4, max: 400 }),
  description: nullableSanitizedString({ max: 2000, multiline: true }).optional(),
  promoType: z.nativeEnum(PromotionType).default(PromotionType.DINING),
  promoCode: nullableSanitizedString({ max: 40 }).optional(),
  discountLabel: nullableSanitizedString({ max: 80 }).optional(),
  imageUrl: optionalSafeUrlInputSchema.optional(),
  imageAlt: nullableSanitizedString({ max: 240 }).optional(),
  startsAt: optionalIsoDateTimeSchema.optional(),
  endsAt: optionalIsoDateTimeSchema.optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const updatePromotionSchema = createPromotionSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const promotionQuerySchema = paginationQuerySchema.extend({
  includeInactive: optionalBooleanQuerySchema,
  promoType: z.nativeEnum(PromotionType).optional(),
  featured: optionalBooleanQuerySchema,
});

// --- Contact Messages ---

export const createContactMessageSchema = z
  .object({
    senderName: sanitizedString({ min: 2, max: 120 }),
    senderEmail: nullableEmailSchema.optional(),
    senderPhone: nullablePhoneSchema.optional(),
    subject: sanitizedString({ min: 2, max: 180 }),
    message: sanitizedString({ min: 10, max: 3000, multiline: true }),
    enquiryTopic: nullableSanitizedString({ max: 120 }).optional(),
  })
  .refine(
    (data) => Boolean(data.senderEmail || data.senderPhone),
    "Please provide either an email address or phone number so our team can respond"
  );

export const updateContactMessageSchema = z
  .object({
    status: z.nativeEnum(EnquiryStatus).optional(),
    internalNotes: nullableSanitizedString({ max: 2000, multiline: true }).optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.internalNotes !== undefined,
    "Status or internalNotes must be provided"
  );

export const contactQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(EnquiryStatus).optional(),
});
