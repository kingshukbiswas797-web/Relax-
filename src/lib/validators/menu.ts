import { z } from "zod";
import { slugify } from "../sanitize";
import {
  nullableInt,
  nullableNumber,
  paginationQuerySchema,
  safeUrlOptionalSchema,
  sanitizedMultiline,
  sanitizedOptionalText,
  sanitizedText,
} from "./common";

export const DIETARY_TYPES = ["VEG", "NON_VEG", "VEGAN", "EGG"] as const;
export const dietaryTypeSchema = z.enum(DIETARY_TYPES);

export const menuCategoryCreateSchema = z.object({
  name: sanitizedText(2, 80, "Category name"),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  description: sanitizedOptionalText(300).default(null),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const menuCategoryUpdateSchema = z.object({
  name: sanitizedText(2, 80, "Category name").optional(),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  description: sanitizedOptionalText(300),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const menuItemCreateSchema = z.object({
  categoryId: z.string().trim().min(1, "Category is required"),
  name: sanitizedText(2, 120, "Dish name"),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 100) : undefined)),
  description: sanitizedMultiline(5, 1000, "Description"),
  price: nullableNumber(0, 100000).default(null),
  priceNote: sanitizedOptionalText(120).default(null),
  currency: sanitizedText(3, 8, "Currency").default("INR"),
  imageUrl: safeUrlOptionalSchema.default(null),
  imageSlotKey: sanitizedOptionalText(40).default(null),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isSpecialRecommendation: z.boolean().default(false),
  dietaryType: dietaryTypeSchema.default("VEG"),
  spiceLevel: sanitizedOptionalText(40).default(null),
  tags: z
    .array(sanitizedText(1, 40, "Tag"))
    .max(12)
    .optional()
    .default([]),
  prepTimeMinutes: nullableInt(1, 240).default(null),
  isOrderableFuture: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const menuItemUpdateSchema = z.object({
  categoryId: z.string().trim().min(1, "Category is required").optional(),
  name: sanitizedText(2, 120, "Dish name").optional(),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 100) : undefined)),
  description: sanitizedMultiline(5, 1000, "Description").optional(),
  price: nullableNumber(0, 100000),
  priceNote: sanitizedOptionalText(120),
  currency: sanitizedText(3, 8, "Currency").optional(),
  imageUrl: safeUrlOptionalSchema,
  imageSlotKey: sanitizedOptionalText(40),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isSpecialRecommendation: z.boolean().optional(),
  dietaryType: dietaryTypeSchema.optional(),
  spiceLevel: sanitizedOptionalText(40),
  tags: z.array(sanitizedText(1, 40, "Tag")).max(12).optional(),
  prepTimeMinutes: nullableInt(1, 240),
  isOrderableFuture: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const menuQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().optional(),
  dietary: dietaryTypeSchema.optional(),
  featured: z.enum(["true", "false"]).optional(),
  special: z.enum(["true", "false"]).optional(),
  search: z.string().trim().max(100).optional(),
  includeUnavailable: z.enum(["true", "false"]).optional(),
});
