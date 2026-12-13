import type { PaginationMeta } from "./AdminTypes";

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RawApiResponse<T> {
  ok: boolean;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export async function adminFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T; meta?: PaginationMeta }> {
  const headers = new Headers(options?.headers);
  if (
    options?.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });

  let payload: RawApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as RawApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.ok) {
    const code = payload?.error?.code || `HTTP_${res.status}`;
    const details = payload?.error?.details;
    let message =
      payload?.error?.message || `Request failed with status ${res.status}`;

    if (Array.isArray(details) && details.length > 0) {
      const firstDetail = details[0] as { path?: string; message?: string };
      if (firstDetail?.message) {
        message = firstDetail.path
          ? `${firstDetail.path}: ${firstDetail.message}`
          : firstDetail.message;
      }
    }

    if (res.status === 401 && typeof window !== "undefined") {
      if (!window.location.pathname.startsWith("/admin/login")) {
        window.location.assign(new URL("/admin/login", window.location.origin).toString());
      }
    }

    throw new AdminApiError(message, res.status, code, details);
  }

  return {
    data: payload.data as T,
    meta: payload.meta,
  };
}

export interface UploadedImageResult {
  url: string;
  storageKey: string;
  provider: "cloudinary" | "local";
  width: number | null;
  height: number | null;
  mimeType: string;
  sizeBytes: number;
}

export async function uploadAdminImage(
  file: File,
  slotKey?: string
): Promise<UploadedImageResult> {
  const formData = new FormData();
  formData.append("file", file);
  if (slotKey && slotKey.trim()) {
    formData.append("slotKey", slotKey.trim());
  }

  const res = await adminFetch<UploadedImageResult>("/api/admin/upload", {
    method: "POST",
    body: formData,
  });

  return res.data;
}

export function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatInrPrice(price: number | null | undefined): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return "Not set";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: price % 1 === 0 ? 0 : 2,
  }).format(price);
}
