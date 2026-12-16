import { AvailabilityStatus, EnquiryStatus } from "@prisma/client";
import { z } from "zod";
import {
  isoDateSchema,
  nullableEmailSchema,
  nullableSanitizedString,
  optionalBooleanQuerySchema,
  optionalSafeUrlInputSchema,
  paginationQuerySchema,
  phoneSchema,
  sanitizedString,
  sanitizedStringArraySchema,
  slugSchema,
} from "@/lib/validators/common";

export const createRoomSchema = z.object({
  name: sanitizedString({ min: 2, max: 120 }),
  slug: slugSchema.optional(),
  roomType: sanitizedString({ min: 2, max: 120 }),
  shortDescription: nullableSanitizedString({ max: 300 }).optional(),
  description: nullableSanitizedString({ max: 2500, multiline: true }).optional(),
  amenities: sanitizedStringArraySchema.default([]),
  bedConfiguration: nullableSanitizedString({ max: 160 }).optional(),
  totalUnits: z.coerce.number().int().min(1).max(200).nullable().optional(),
  maxAdults: z.coerce.number().int().min(1).max(20).nullable().optional(),
  maxChildren: z.coerce.number().int().min(0).max(20).nullable().optional(),
  maxOccupancy: z.coerce.number().int().min(1).max(30).nullable().optional(),
  pricePerNightInPaise: z.coerce.number().int().min(0).max(50_000_000).nullable().optional(),
  currency: sanitizedString({ min: 3, max: 3 }).default("INR"),
  isAirConditioned: z.boolean().default(true),
  isBookableOnline: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  imageUrl: optionalSafeUrlInputSchema.optional(),
  imageAlt: nullableSanitizedString({ max: 240 }).optional(),
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  seoTitle: nullableSanitizedString({ max: 160 }).optional(),
  seoDescription: nullableSanitizedString({ max: 320 }).optional(),
});

export const updateRoomSchema = createRoomSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const roomAvailabilityRangeQuerySchema = z.object({
  checkIn: isoDateSchema,
  checkOut: isoDateSchema,
});

const singleAvailabilitySlotSchema = z.object({
  date: isoDateSchema,
  status: z.nativeEnum(AvailabilityStatus),
  availableUnits: z.coerce.number().int().min(0).max(200).nullable().optional(),
  overridePriceInPaise: z.coerce.number().int().min(0).max(50_000_000).nullable().optional(),
  notes: nullableSanitizedString({ max: 500 }).optional(),
});

export const upsertRoomAvailabilitySchema = z.union([
  z.object({
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    status: z.nativeEnum(AvailabilityStatus),
    availableUnits: z.coerce.number().int().min(0).max(200).nullable().optional(),
    overridePriceInPaise: z.coerce.number().int().min(0).max(50_000_000).nullable().optional(),
    notes: nullableSanitizedString({ max: 500 }).optional(),
  }),
  z.object({
    entries: z.array(singleAvailabilitySlotSchema).min(1).max(90),
  }),
]);

export const createRoomEnquirySchema = z.object({
  roomId: nullableSanitizedString({ max: 128 }).optional(),
  guestName: sanitizedString({ min: 2, max: 120 }),
  guestEmail: nullableEmailSchema.optional(),
  guestPhone: phoneSchema,
  checkInDate: isoDateSchema,
  checkOutDate: isoDateSchema,
  adultsCount: z.coerce.number().int().min(1).max(40),
  childrenCount: z.coerce.number().int().min(0).max(40).default(0),
  roomsRequested: z.coerce.number().int().min(1).max(20).default(1),
  specialRequests: nullableSanitizedString({ max: 1500, multiline: true }).optional(),
});

export const updateRoomEnquirySchema = z
  .object({
    status: z.nativeEnum(EnquiryStatus).optional(),
    internalNotes: nullableSanitizedString({ max: 2000, multiline: true }).optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.internalNotes !== undefined,
    "Status or internalNotes must be provided"
  );

export const roomEnquiryQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(EnquiryStatus).optional(),
  includeInactive: optionalBooleanQuerySchema,
});
