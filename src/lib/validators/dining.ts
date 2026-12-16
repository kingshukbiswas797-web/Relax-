import { DiningAreaType, EnquiryStatus } from "@prisma/client";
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

export const createDiningAreaSchema = z.object({
  name: sanitizedString({ min: 2, max: 120 }),
  slug: slugSchema.optional(),
  areaType: z.nativeEnum(DiningAreaType),
  shortTagline: nullableSanitizedString({ max: 220 }).optional(),
  description: nullableSanitizedString({ max: 2500, multiline: true }).optional(),
  highlights: sanitizedStringArraySchema.default([]),
  capacity: z.coerce.number().int().min(1).max(1000).nullable().optional(),
  minPartySize: z.coerce.number().int().min(1).max(100).nullable().optional(),
  maxPartySize: z.coerce.number().int().min(1).max(1000).nullable().optional(),
  isAirConditioned: z.boolean().default(false),
  isReservable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  imageUrl: optionalSafeUrlInputSchema.optional(),
  imageAlt: nullableSanitizedString({ max: 240 }).optional(),
  slotKey: nullableSanitizedString({ max: 80 }).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  seoTitle: nullableSanitizedString({ max: 160 }).optional(),
  seoDescription: nullableSanitizedString({ max: 320 }).optional(),
});

export const updateDiningAreaSchema = createDiningAreaSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided for update"
);

export const createTableReservationSchema = z.object({
  diningAreaId: nullableSanitizedString({ max: 128 }).optional(),
  guestName: sanitizedString({ min: 2, max: 120 }),
  guestEmail: nullableEmailSchema.optional(),
  guestPhone: phoneSchema,
  reservationDate: isoDateSchema,
  preferredTimeSlot: sanitizedString({ min: 2, max: 80 }),
  partySize: z.coerce.number().int().min(1).max(100),
  occasion: nullableSanitizedString({ max: 120 }).optional(),
  specialRequests: nullableSanitizedString({ max: 1500, multiline: true }).optional(),
});

export const updateTableReservationSchema = z
  .object({
    status: z.nativeEnum(EnquiryStatus).optional(),
    internalNotes: nullableSanitizedString({ max: 2000, multiline: true }).optional(),
  })
  .refine(
    (data) => data.status !== undefined || data.internalNotes !== undefined,
    "Status or internalNotes must be provided"
  );

export const reservationQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(EnquiryStatus).optional(),
  includeInactive: optionalBooleanQuerySchema,
});
