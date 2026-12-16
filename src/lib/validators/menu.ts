import { DietaryType } from "@prisma/client";
import { z } from "zod";
import {
  nullableSanitizedString,
  optionalBooleanQuerySchema,
  optionalSafeUrlInputSchema,
  paginationQuerySchema,
  sanitizedString,
  sanitizedStringArraySchema,
  slugSchema,
} from "@/lib/validators/common";

export const createMenuCategorySchema = z.object({
  name: sanitizedString({ min: 2, max: 100 }),
  slug: slugSchema.optional(),
  description: nullableSanitizedString({ max: 1000, multiline: true }).optional(),
  imageUrl: optionalSafeUrlInputSchema.optional(),
  imageAlt: nullableSanitizedString({ max: 240 }).optional(),
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: nullableSanitizedString({ max: 160 }).optional(),
  seoDescription: nullableSanitizedString({ max: 320 }).optional(),
});

export const updateMenuCategorySchema = createMenuCategorySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const createMenuItemSchema = z.object({
  categoryId: sanitizedString({ min: 1, max: 128 }),
  name: sanitizedString({ min: 2, max: 140 }),
  slug: slugSchema.optional(),
  description: nullableSanitizedString({ max: 1500, multiline: true }).optional(),
  priceInPaise: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
  currency: sanitizedString({ min: 3, max: 3 }).default("INR"),
  priceDisplayLabel: nullableSanitizedString({ max: 60 }).optional(),
  dietaryType: z.nativeEnum(DietaryType).default(DietaryType.VEG),
  specialTags: sanitizedStringArraySchema.default([]),
  spiceLevel: z.coerce.number().int().min(0).max(5).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isRecommended: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  isOrderable: z.boolean().default(false),
  prepTimeMinutes: z.coerce.number().int().min(1).max(240).nullable().optional(),
  taxRateBps: z.coerce.number().int().min(0).max(5000).nullable().optional(),
  imageUrl: optionalSafeUrlInputSchema.optional(),
  imageAlt: nullableSanitizedString({ max: 240 }).optional(),
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  seoTitle: nullableSanitizedString({ max: 160 }).optional(),
  seoDescription: nullableSanitizedString({ max: 320 }).optional(),
});

export const updateMenuItemSchema = createMenuItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const menuQuerySchema = paginationQuerySchema.extend({
  category: nullableSanitizedString({ max: 120 }).optional(),
  dietaryType: z.nativeEnum(DietaryType).optional(),
  featured: optionalBooleanQuerySchema,
  recommended: optionalBooleanQuerySchema,
  search: nullableSanitizedString({ max: 120 }).optional(),
  includeUnavailable: optionalBooleanQuerySchema,
});
