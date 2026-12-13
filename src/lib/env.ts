import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable"),
  AUTH_SECRET: z.string().optional().default(""),
  LOCAL_UPLOAD_DIR: z.string().min(1).default("./storage/uploads"),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  CLOUDINARY_FOLDER: z.string().min(1).default("relax-hospitality"),
  NEXT_PUBLIC_SITE_URL: z.string().min(1).default("http://localhost:3000"),
  RATE_LIMIT_FORM_MAX: z.coerce.number().int().positive().default(5),
  RATE_LIMIT_FORM_WINDOW_MS: z.coerce.number().int().positive().default(600_000),
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_LOGIN_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
});

export type AppEnv = z.infer<typeof envSchema>;

const DEV_FALLBACK_AUTH_SECRET = "relax-dev-only-insecure-secret-change-in-production-2026";

let warnedMissingSecret = false;

export function getEnv(): AppEnv {
  return envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    LOCAL_UPLOAD_DIR: process.env.LOCAL_UPLOAD_DIR,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    RATE_LIMIT_FORM_MAX: process.env.RATE_LIMIT_FORM_MAX,
    RATE_LIMIT_FORM_WINDOW_MS: process.env.RATE_LIMIT_FORM_WINDOW_MS,
    RATE_LIMIT_LOGIN_MAX: process.env.RATE_LIMIT_LOGIN_MAX,
    RATE_LIMIT_LOGIN_WINDOW_MS: process.env.RATE_LIMIT_LOGIN_WINDOW_MS,
  });
}

export function getAuthSecret(): string {
  const current = getEnv();
  const raw = current.AUTH_SECRET.trim();

  if (raw.length >= 16) {
    return raw;
  }

  if (current.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be configured with at least 16 characters in production.");
  }

  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      JSON.stringify({
        level: "warn",
        message: "AUTH_SECRET is not set; using development-only fallback secret.",
      })
    );
  }

  return DEV_FALLBACK_AUTH_SECRET;
}

export function isCloudinaryConfigured(): boolean {
  const current = getEnv();
  return Boolean(
    current.CLOUDINARY_CLOUD_NAME.trim() &&
      current.CLOUDINARY_API_KEY.trim() &&
      current.CLOUDINARY_API_SECRET.trim()
  );
}

export function getStorageMode(): "cloudinary" | "local" {
  return isCloudinaryConfigured() ? "cloudinary" : "local";
}
