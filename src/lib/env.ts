import path from "node:path";

const DEV_AUTH_SECRET_FALLBACK =
  "relax-tehatta-local-dev-auth-secret-change-in-production-2026";

export const DEFAULT_LOCAL_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable";

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim();
  return raw && raw.length > 0 ? raw : DEFAULT_LOCAL_DATABASE_URL;
}

export function isLocalPgliteUrl(databaseUrl: string): boolean {
  if (process.env.LOCAL_PG_ACTIVE === "true" || process.env.LOCAL_PG_ACTIVE === "1") {
    return true;
  }

  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.toLowerCase();
    const isLoopback = host === "127.0.0.1" || host === "localhost";
    if (!isLoopback) return false;

    const port = Number.parseInt(parsed.port || "5432", 10);
    const configuredLocalPort = parsePositiveInt(process.env.LOCAL_PG_PORT, 55432);
    const configuredTestPort = parsePositiveInt(process.env.LOCAL_PG_TEST_PORT, 55433);

    if (port === configuredLocalPort || port === configuredTestPort) {
      return true;
    }

    // Non-standard local PGlite ephemeral ports in 55432-65535
    return port >= 55432 && port <= 65535;
  } catch {
    return false;
  }
}

export function getPgPoolMax(databaseUrl = getDatabaseUrl()): number {
  const explicit = process.env.PG_POOL_MAX?.trim();
  if (explicit) {
    return parsePositiveInt(explicit, 2);
  }
  return isLocalPgliteUrl(databaseUrl) ? 2 : 10;
}

export function getAuthSecret(): string {
  const raw = process.env.AUTH_SECRET?.trim() ?? "";
  const isProd = process.env.NODE_ENV === "production";
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  if (isProd && !isBuildPhase) {
    if (raw.length < 32) {
      throw new Error(
        "AUTH_SECRET environment variable must be configured with at least 32 characters in production."
      );
    }
    return raw;
  }

  return raw.length >= 32 ? raw : DEV_AUTH_SECRET_FALLBACK;
}

export function getUploadStorageDir(): string {
  const configured = process.env.UPLOAD_STORAGE_DIR?.trim();
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured && configured.length > 0 ? configured : "./storage/uploads");
}

export function getMaxUploadBytes(): number {
  return parsePositiveInt(process.env.MAX_UPLOAD_BYTES, 5 * 1024 * 1024);
}

export function getCloudinaryConfig(): {
  enabled: boolean;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";

  return {
    enabled: Boolean(cloudName && apiKey && apiSecret),
    cloudName,
    apiKey,
    apiSecret,
  };
}

export function getStorageMode(): "local" | "cloudinary" {
  return getCloudinaryConfig().enabled ? "cloudinary" : "local";
}

export function getRateLimitConfig(): {
  windowMs: number;
  formMax: number;
  loginMax: number;
} {
  return {
    windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 900_000),
    formMax: parsePositiveInt(process.env.RATE_LIMIT_FORM_MAX, 10),
    loginMax: parsePositiveInt(process.env.RATE_LIMIT_LOGIN_MAX, 10),
  };
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
