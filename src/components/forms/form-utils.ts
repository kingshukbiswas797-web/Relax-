export interface FieldErrorItem {
  field?: string;
  message: string;
}

export function getTodayIstDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDaysToDateOnly(dateOnly: string, days: number): string {
  const [y, m, d] = dateOnly.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

export function diffDaysDateOnly(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const startMs = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endMs = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((endMs - startMs) / (24 * 60 * 60 * 1000));
}

export function isValidPhoneNumber(value: string): boolean {
  const cleaned = value.trim().replace(/[\s\-().]/g, "");
  return /^\+?\d{10,15}$/.test(cleaned);
}

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export interface ParsedApiError {
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
  blockedDates: string[];
  existingReferenceCode?: string;
}

export function parseApiErrorResponse(
  payload: unknown,
  fallbackMessage = "Something went wrong. Please try again."
): ParsedApiError {
  const result: ParsedApiError = {
    code: "UNKNOWN_ERROR",
    message: fallbackMessage,
    fieldErrors: {},
    blockedDates: [],
  };

  if (!payload || typeof payload !== "object") {
    return result;
  }

  const errObj = (payload as { error?: unknown }).error;
  if (!errObj || typeof errObj !== "object") {
    return result;
  }

  const rec = errObj as Record<string, unknown>;
  if (typeof rec.code === "string" && rec.code.trim()) {
    result.code = rec.code;
  }
  if (typeof rec.message === "string" && rec.message.trim()) {
    result.message = rec.message;
  }

  if (Array.isArray(rec.details)) {
    for (const item of rec.details) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as { path?: unknown }).path === "string" &&
        typeof (item as { message?: unknown }).message === "string"
      ) {
        const path = (item as { path: string }).path;
        const message = (item as { message: string }).message;
        if (path && !result.fieldErrors[path]) {
          result.fieldErrors[path] = message;
        }
      }
    }
  } else if (rec.details && typeof rec.details === "object") {
    const details = rec.details as Record<string, unknown>;
    if (Array.isArray(details.blockedDates)) {
      result.blockedDates = details.blockedDates.filter(
        (d): d is string => typeof d === "string"
      );
    }
    if (typeof details.existingReferenceCode === "string") {
      result.existingReferenceCode = details.existingReferenceCode;
    }
  }

  return result;
}
