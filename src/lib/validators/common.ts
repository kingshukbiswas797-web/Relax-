import { z } from "zod";
import {
  sanitizeMultilineText,
  sanitizePhone,
  sanitizeSafeUrl,
  sanitizeText,
} from "../sanitize";

export const ENQUIRY_STATUSES = [
  "PENDING",
  "CONTACTED",
  "CONFIRMED",
  "CANCELLED",
  "RESOLVED",
] as const;

export const enquiryStatusSchema = z.enum(ENQUIRY_STATUSES);

export const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

function preprocessNullableNumber(val: unknown): unknown {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "") return null;
    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? val : parsed;
  }
  return val;
}

export const nullableNumber = (min: number, max: number) =>
  z.preprocess(
    preprocessNullableNumber,
    z.number().finite().min(min).max(max).nullable().optional()
  );

export const nullableInt = (min: number, max: number) =>
  z.preprocess(
    preprocessNullableNumber,
    z.number().int().min(min).max(max).nullable().optional()
  );

function preprocessNullableDate(val: unknown): unknown {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") {
    if (typeof val === "string" && val.trim() === "") return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? val : d;
  }
  return val;
}

export const nullableDate = z.preprocess(
  preprocessNullableDate,
  z.date().nullable().optional()
);

export const sanitizedText = (minLen: number, maxLen: number, fieldLabel = "Field") =>
  z
    .string()
    .transform((val) => sanitizeText(val, maxLen))
    .refine((val) => val.length >= minLen, {
      message: `${fieldLabel} must be at least ${minLen} characters`,
    });

export const sanitizedOptionalText = (maxLen: number) =>
  z
    .string()
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      const cleaned = sanitizeText(val, maxLen);
      return cleaned.length > 0 ? cleaned : null;
    });

export const sanitizedMultiline = (minLen: number, maxLen: number, fieldLabel = "Text") =>
  z
    .string()
    .transform((val) => sanitizeMultilineText(val, maxLen))
    .refine((val) => val.length >= minLen, {
      message: `${fieldLabel} must be at least ${minLen} characters`,
    });

export const sanitizedOptionalMultiline = (maxLen: number) =>
  z
    .string()
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      const cleaned = sanitizeMultilineText(val, maxLen);
      return cleaned.length > 0 ? cleaned : null;
    });

export const phoneRequiredSchema = z
  .string()
  .transform((val) => sanitizePhone(val))
  .refine((val): val is string => val !== null, {
    message: "Please enter a valid 10 to 15 digit phone number",
  });

export const phoneOptionalSchema = z
  .string()
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val.trim() === "") return null;
    const cleaned = sanitizePhone(val);
    if (!cleaned) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid 10 to 15 digit phone number",
      });
      return z.NEVER;
    }
    return cleaned;
  });

export const optionalEmailSchema = z
  .string()
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val.trim() === "") return null;
    const trimmed = val.trim().toLowerCase();
    const parsed = z.string().email().safeParse(trimmed);
    if (!parsed.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid email address",
      });
      return z.NEVER;
    }
    return trimmed;
  });

export const safeUrlOptionalSchema = z
  .string()
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val.trim() === "") return null;
    const safe = sanitizeSafeUrl(val);
    if (!safe) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL must be a valid http(s) URL or root-relative path",
      });
      return z.NEVER;
    }
    return safe;
  });

export const safeUrlRequiredSchema = z
  .string()
  .transform((val, ctx) => {
    const safe = sanitizeSafeUrl(val);
    if (!safe) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL must be a valid http(s) URL or root-relative path",
      });
      return z.NEVER;
    }
    return safe;
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

export const adminEnquiryUpdateSchema = z.object({
  status: enquiryStatusSchema.optional(),
  internalNotes: sanitizedOptionalMultiline(2000),
});
