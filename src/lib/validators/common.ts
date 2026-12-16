import { z } from "zod";
import { isValidIsoDate } from "@/lib/booking-engine";
import {
  sanitizeNullableText,
  sanitizeStringArray,
  sanitizeText,
  sanitizeUrl,
} from "@/lib/sanitize";

export function sanitizedString(options: {
  min?: number;
  max?: number;
  multiline?: boolean;
  message?: string;
} = {}) {
  const min = options.min ?? 1;
  const max = options.max ?? 500;

  return z
    .string()
    .transform((val) => sanitizeText(val, { multiline: options.multiline }))
    .pipe(
      z
        .string()
        .min(min, options.message ?? `Must be at least ${min} character(s)`)
        .max(max, `Must be at most ${max} characters`)
    );
}

export function nullableSanitizedString(options: {
  max?: number;
  multiline?: boolean;
} = {}) {
  const max = options.max ?? 2000;

  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => sanitizeNullableText(val, { multiline: options.multiline }))
    .refine((val) => val === null || val.length <= max, {
      message: `Must be at most ${max} characters`,
    });
}

export const sanitizedStringArraySchema = z
  .array(z.string())
  .max(50)
  .transform((items) => sanitizeStringArray(items));

export const safeUrlSchema = z
  .string()
  .transform((val) => sanitizeUrl(val))
  .refine((val): val is string => val !== null, {
    message: "Must be a valid http(s) URL or safe relative path",
  });

export const nullableSafeUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined) return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    return sanitizeUrl(trimmed);
  })
  .refine(
    (val) => val === null || typeof val === "string",
    "Must be a valid http(s) URL or safe relative path"
  );

export function parseSafeUrlOrThrow(
  raw: string | null | undefined,
  ctx: z.RefinementCtx
): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const sanitized = sanitizeUrl(trimmed);
  if (!sanitized) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "URL must use http://, https://, or a safe relative / path",
    });
    return z.NEVER;
  }
  return sanitized;
}

export const optionalSafeUrlInputSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val, ctx) => parseSafeUrlOrThrow(val, ctx));

export const phoneSchema = z
  .string()
  .transform((val) => sanitizeText(val))
  .refine((val) => {
    const digits = val.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15 && /^[+\d\s()-]{10,24}$/.test(val);
  }, "Please enter a valid 10 to 15 digit phone number");

export const nullablePhoneSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => sanitizeNullableText(val))
  .refine((val) => {
    if (val === null) return true;
    const digits = val.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15 && /^[+\d\s()-]{10,24}$/.test(val);
  }, "Please enter a valid 10 to 15 digit phone number");

export const emailSchema = z
  .string()
  .transform((val) => sanitizeText(val).toLowerCase())
  .pipe(z.string().email("Please enter a valid email address").max(254));

export const nullableEmailSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    const cleaned = sanitizeNullableText(val);
    return cleaned ? cleaned.toLowerCase() : null;
  })
  .refine((val) => {
    if (val === null) return true;
    return z.string().email().max(254).safeParse(val).success;
  }, "Please enter a valid email address");

export const isoDateSchema = z
  .string()
  .transform((val) => sanitizeText(val))
  .refine((val) => isValidIsoDate(val), {
    message: "Date must be a valid YYYY-MM-DD calendar date",
  });

export const idSchema = sanitizedString({
  min: 1,
  max: 128,
  message: "Identifier is required",
});

export const slugSchema = z
  .string()
  .transform((val) => sanitizeText(val).toLowerCase())
  .refine((val) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val) && val.length <= 100, {
    message: "Slug may only contain lowercase letters, numbers, and hyphens",
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const optionalBooleanQuerySchema = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (typeof val === "boolean") return val;
    return val === "true" || val === "1";
  });
