import type { DietaryType, GalleryCategory } from "@prisma/client";

export interface ParsedApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
  retryAfterSeconds?: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayIstIso(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!parts) return isoDate;
  const year = Number.parseInt(parts[1], 10);
  const month = Number.parseInt(parts[2], 10);
  const day = Number.parseInt(parts[3], 10);
  const utc = Date.UTC(year, month - 1, day) + days * MS_PER_DAY;
  return new Date(utc).toISOString().slice(0, 10);
}

export function formatPaiseToInr(
  paise: number | null | undefined,
  fallback = "Price available on request"
): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) {
    return fallback;
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

export function isValidClientPhone(value: string): boolean {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  return (
    digits.length >= 10 &&
    digits.length <= 15 &&
    /^[+\d\s()-]{10,24}$/.test(trimmed)
  );
}

export function isValidClientEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254;
}

export function buildWhatsAppHref(rawNumber: string | null | undefined, text?: string): string | null {
  if (!rawNumber) return null;
  const digits = rawNumber.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${normalized}${query}`;
}

export function parseApiError(
  status: number,
  payload: unknown,
  fallbackMessage = "Something went wrong. Please check your details and try again."
): ParsedApiError {
  const fieldErrors: Record<string, string> = {};
  let code = "ERROR";
  let message = fallbackMessage;
  let retryAfterSeconds: number | undefined;

  if (payload && typeof payload === "object" && "error" in payload) {
    const errObj = (payload as { error?: unknown }).error;
    if (errObj && typeof errObj === "object") {
      const rec = errObj as Record<string, unknown>;
      if (typeof rec.code === "string" && rec.code.trim()) {
        code = rec.code;
      }
      if (typeof rec.message === "string" && rec.message.trim()) {
        message = rec.message;
      }
      if (Array.isArray(rec.details)) {
        for (const issue of rec.details) {
          if (issue && typeof issue === "object") {
            const iRec = issue as Record<string, unknown>;
            const path = typeof iRec.path === "string" ? iRec.path : "";
            const msg = typeof iRec.message === "string" ? iRec.message : "";
            if (path && msg && !fieldErrors[path]) {
              fieldErrors[path] = msg;
            }
          }
        }
      } else if (rec.details && typeof rec.details === "object") {
        const dRec = rec.details as Record<string, unknown>;
        if (typeof dRec.retryAfterSeconds === "number") {
          retryAfterSeconds = dRec.retryAfterSeconds;
        }
      }
    }
  }

  if (status === 429) {
    const waitHint = retryAfterSeconds
      ? ` Please wait about ${retryAfterSeconds} seconds before trying again.`
      : " Please wait a little while before submitting again.";
    return {
      status,
      code: "RATE_LIMITED",
      message: `${message}${waitHint}`,
      fieldErrors,
      retryAfterSeconds,
    };
  }

  return {
    status,
    code,
    message,
    fieldErrors,
    retryAfterSeconds,
  };
}

export const DIETARY_LABELS: Record<DietaryType, { label: string; badgeVariant: "veg" | "nonveg" | "egg" | "vegan" }> = {
  VEG: { label: "Veg", badgeVariant: "veg" },
  NON_VEG: { label: "Non-Veg", badgeVariant: "nonveg" },
  EGG: { label: "Egg", badgeVariant: "egg" },
  VEGAN: { label: "Vegan", badgeVariant: "vegan" },
};

export const GALLERY_CATEGORY_LABELS: Record<GalleryCategory, string> = {
  EXTERIOR: "Exterior",
  INTERIORS: "Interiors",
  AC_DINING: "AC Dining",
  COTTAGE_DINING: "Cottage Dining",
  GARDEN_LAWN: "Garden & Lawn",
  SIGNATURE_DISHES: "Signature Dishes",
  GUEST_ROOMS: "Guest Rooms",
  BAR_SOCIAL: "Bar & Social",
  EVENTS_AMBIENCE: "Events & Ambience",
};

export const GALLERY_CATEGORIES_ORDERED: GalleryCategory[] = [
  "EXTERIOR",
  "INTERIORS",
  "AC_DINING",
  "COTTAGE_DINING",
  "GARDEN_LAWN",
  "SIGNATURE_DISHES",
  "GUEST_ROOMS",
  "BAR_SOCIAL",
  "EVENTS_AMBIENCE",
];
