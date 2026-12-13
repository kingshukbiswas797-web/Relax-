import { z } from "zod";
import { slugify } from "../sanitize";
import {
  adminEnquiryUpdateSchema,
  dateOnlySchema,
  enquiryStatusSchema,
  nullableInt,
  nullableNumber,
  optionalEmailSchema,
  paginationQuerySchema,
  phoneRequiredSchema,
  safeUrlRequiredSchema,
  sanitizedMultiline,
  sanitizedOptionalMultiline,
  sanitizedOptionalText,
  sanitizedText,
} from "./common";

export const AVAILABILITY_STATUSES = [
  "AVAILABLE",
  "BOOKED",
  "BLOCKED",
  "ENQUIRY_HOLD",
] as const;

export const availabilityStatusSchema = z.enum(AVAILABILITY_STATUSES);

export const roomCreateSchema = z.object({
  name: sanitizedText(2, 120, "Room name"),
  roomNumber: sanitizedOptionalText(40).default(null),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  description: sanitizedMultiline(10, 2000, "Description"),
  isAc: z.boolean().default(true),
  bedConfiguration: sanitizedText(2, 120, "Bed configuration"),
  maxOccupancy: nullableInt(1, 20).default(null),
  totalUnits: nullableInt(1, 200).default(null),
  facilities: z.array(sanitizedText(1, 80, "Facility")).max(20).optional().default([]),
  photos: z.array(safeUrlRequiredSchema).max(12).optional().default([]),
  imageSlotKey: sanitizedOptionalText(40).default(null),
  pricePerNight: nullableNumber(0, 500000).default(null),
  priceNote: sanitizedOptionalText(120).default(null),
  isAvailable: z.boolean().default(true),
  availabilityNote: sanitizedOptionalText(200).default(null),
  isFeatured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const roomUpdateSchema = z.object({
  name: sanitizedText(2, 120, "Room name").optional(),
  roomNumber: sanitizedOptionalText(40),
  slug: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() ? slugify(val, 80) : undefined)),
  description: sanitizedMultiline(10, 2000, "Description").optional(),
  isAc: z.boolean().optional(),
  bedConfiguration: sanitizedText(2, 120, "Bed configuration").optional(),
  maxOccupancy: nullableInt(1, 20),
  totalUnits: nullableInt(1, 200),
  facilities: z.array(sanitizedText(1, 80, "Facility")).max(20).optional(),
  photos: z.array(safeUrlRequiredSchema).max(12).optional(),
  imageSlotKey: sanitizedOptionalText(40),
  pricePerNight: nullableNumber(0, 500000),
  priceNote: sanitizedOptionalText(120),
  isAvailable: z.boolean().optional(),
  availabilityNote: sanitizedOptionalText(200),
  isFeatured: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const roomAvailabilityCheckQuerySchema = z.object({
  checkIn: dateOnlySchema,
  checkOut: dateOnlySchema,
});

export const roomAvailabilityPutSchema = z
  .object({
    dates: z.array(dateOnlySchema).min(1).max(60).optional(),
    startDate: dateOnlySchema.optional(),
    endDate: dateOnlySchema.optional(),
    status: availabilityStatusSchema,
    unitsAvailable: nullableInt(0, 200).default(null),
    notes: sanitizedOptionalText(300).default(null),
  })
  .refine(
    (data) => Boolean((data.dates && data.dates.length > 0) || (data.startDate && data.endDate)),
    {
      message: "Provide either dates[] or both startDate and endDate",
    }
  );

export const roomEnquiryCreateSchema = z.object({
  roomId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null))
    .default(null),
  guestName: sanitizedText(2, 120, "Guest name"),
  contactNumber: phoneRequiredSchema,
  guestEmail: optionalEmailSchema.default(null),
  checkInDate: dateOnlySchema,
  checkOutDate: dateOnlySchema,
  guestsCount: z.coerce.number().int().min(1, "At least 1 guest is required").max(30),
  specialRequirements: sanitizedOptionalMultiline(1000).default(null),
});

export const roomEnquiryQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: enquiryStatusSchema.optional(),
});

export const roomEnquiryUpdateSchema = adminEnquiryUpdateSchema;
