import { z } from "zod";
import { slugify } from "../sanitize";
import {
  adminEnquiryUpdateSchema,
  dateOnlySchema,
  enquiryStatusSchema,
  nullableInt,
  optionalEmailSchema,
  paginationQuerySchema,
  phoneRequiredSchema,
  safeUrlOptionalSchema,
  sanitizedMultiline,
  sanitizedOptionalMultiline,
  sanitizedOptionalText,
  sanitizedText,
} from "./common";

export const DINING_AREA_TYPES = [
  "AC_DINING",
  "INDOOR_DINING",
  "COTTAGE_DINING",
  "GARDEN_LAWN",
] as const;

export const diningAreaTypeSchema = z.enum(DINING_AREA_TYPES);

export const diningAreaCreateSchema = z.object({
  name: sanitizedText(2, 100, "Dining area name"),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  areaType: diningAreaTypeSchema,
  description: sanitizedMultiline(10, 1500, "Description"),
  capacity: nullableInt(1, 1000).default(null),
  seatingNotes: sanitizedOptionalText(240).default(null),
  features: z.array(sanitizedText(1, 80, "Feature")).max(15).optional().default([]),
  imageUrl: safeUrlOptionalSchema.default(null),
  imageSlotKey: sanitizedOptionalText(40).default(null),
  isAc: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const diningAreaUpdateSchema = z.object({
  name: sanitizedText(2, 100, "Dining area name").optional(),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  areaType: diningAreaTypeSchema.optional(),
  description: sanitizedMultiline(10, 1500, "Description").optional(),
  capacity: nullableInt(1, 1000),
  seatingNotes: sanitizedOptionalText(240),
  features: z.array(sanitizedText(1, 80, "Feature")).max(15).optional(),
  imageUrl: safeUrlOptionalSchema,
  imageSlotKey: sanitizedOptionalText(40),
  isAc: z.boolean().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const tableReservationCreateSchema = z.object({
  diningAreaId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null))
    .default(null),
  guestName: sanitizedText(2, 120, "Guest name"),
  contactNumber: phoneRequiredSchema,
  guestEmail: optionalEmailSchema.default(null),
  preferredDate: dateOnlySchema,
  preferredTime: sanitizedText(2, 40, "Preferred time"),
  guestsCount: z.coerce.number().int().min(1, "At least 1 guest is required").max(100),
  additionalRequests: sanitizedOptionalMultiline(1000).default(null),
});

export const tableReservationQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: enquiryStatusSchema.optional(),
});

export const tableReservationUpdateSchema = adminEnquiryUpdateSchema;
