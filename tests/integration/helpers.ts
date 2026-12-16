import { execFileSync } from "node:child_process";
import { NextRequest } from "next/server";
import type { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  type AuthenticatedAdmin,
} from "@/lib/auth";
import { clearRateLimiter } from "@/lib/rate-limit";

// Ensure loopback requests in tests never traverse session proxy variables
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = "127.0.0.1,localhost";
process.env.no_proxy = "127.0.0.1,localhost";

export { prisma };

const ALL_TABLES_SQL = `
  TRUNCATE TABLE
    "room_availability",
    "booking_enquiries",
    "table_reservation_enquiries",
    "menu_items",
    "menu_categories",
    "dining_areas",
    "rooms",
    "gallery_images",
    "testimonials",
    "promotions",
    "contact_messages",
    "business_information",
    "social_links",
    "website_settings",
    "admin_users",
    "users"
  RESTART IDENTITY CASCADE;
`;

let migrationsVerified = false;

function runNpxCommand(args: string[]) {
  const isWin = process.platform === "win32";
  const bin = isWin ? process.env.ComSpec || "cmd.exe" : "npx";
  const finalArgs = isWin ? ["/d", "/c", "npx.cmd", ...args] : args;

  execFileSync(bin, finalArgs, {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NO_PROXY: "127.0.0.1,localhost",
      no_proxy: "127.0.0.1,localhost",
    },
    stdio: "pipe",
  });
}

/**
 * Ensures Prisma migrations have been applied to the active database
 * (useful when running against a fresh ephemeral PGlite instance).
 */
export async function ensureMigrationsApplied(): Promise<void> {
  if (migrationsVerified) return;

  try {
    await prisma.$queryRaw`SELECT 1 FROM "_prisma_migrations" LIMIT 1`;
    migrationsVerified = true;
    return;
  } catch {
    runNpxCommand(["prisma", "migrate", "deploy"]);
    migrationsVerified = true;
  }
}

/**
 * Truncates all 16 application tables cleanly in dependency order.
 */
export async function truncateAllTables(): Promise<void> {
  await ensureMigrationsApplied();
  await prisma.$executeRawUnsafe(ALL_TABLES_SQL);
}

/**
 * Runs the canonical idempotent Prisma seed script against the active database.
 */
export function runSeedScript(): void {
  runNpxCommand(["tsx", "prisma/seed.ts"]);
}

/**
 * Resets all 16 tables, clears in-memory rate limits, and re-runs prisma/seed.ts.
 */
export async function resetAndSeedDatabase(): Promise<void> {
  clearRateLimiter();
  await truncateAllTables();
  runSeedScript();
}

export function clearTestRateLimits(): void {
  clearRateLimiter();
}

export async function getSeededAdmin(role: AdminRole = "ADMIN"): Promise<AuthenticatedAdmin> {
  const email =
    role === "ADMIN"
      ? (process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local").trim().toLowerCase()
      : (process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local").trim().toLowerCase();

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!admin) {
    throw new Error(`Seeded ${role} user (${email}) not found. Call resetAndSeedDatabase() first.`);
  }

  return admin;
}

export async function createSessionCookieHeader(
  admin: Pick<AuthenticatedAdmin, "id" | "email" | "name" | "role">
): Promise<string> {
  const token = await signSessionToken({
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });
  return `${SESSION_COOKIE_NAME}=${token}`;
}

export function buildNextRequest(
  pathWithQuery: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    cookie?: string;
    ip?: string;
  } = {}
): NextRequest {
  const url = new URL(pathWithQuery, "http://127.0.0.1:3000");
  const headers = new Headers(options.headers);

  if (options.ip) {
    headers.set("x-forwarded-for", options.ip);
  } else if (!headers.has("x-forwarded-for")) {
    headers.set("x-forwarded-for", "127.0.0.1");
  }

  if (options.cookie) {
    headers.set("cookie", options.cookie);
  }

  let bodyInit: string | undefined;
  if (options.body !== undefined) {
    if (typeof options.body === "string") {
      bodyInit = options.body;
    } else {
      bodyInit = JSON.stringify(options.body);
      if (!headers.has("content-type")) {
        headers.set("content-type", "application/json");
      }
    }
  }

  return new NextRequest(url, {
    method: options.method ?? "GET",
    headers,
    ...(bodyInit !== undefined ? { body: bodyInit } : {}),
  });
}

export function buildMultipartNextRequest(
  pathWithQuery: string,
  formData: FormData,
  options: {
    method?: string;
    cookie?: string;
    ip?: string;
    headers?: Record<string, string>;
  } = {}
): NextRequest {
  const url = new URL(pathWithQuery, "http://127.0.0.1:3000");
  const headers = new Headers(options.headers);

  headers.set("x-forwarded-for", options.ip ?? "127.0.0.1");
  if (options.cookie) {
    headers.set("cookie", options.cookie);
  }

  return new NextRequest(url, {
    method: options.method ?? "POST",
    headers,
    body: formData,
  });
}

export async function readJsonEnvelope<T = unknown>(res: Response): Promise<{
  status: number;
  headers: Headers;
  body: {
    success: boolean;
    data?: T;
    meta?: Record<string, unknown>;
    error?: { code: string; message: string; details?: unknown };
  };
}> {
  const body = (await res.json()) as {
    success: boolean;
    data?: T;
    meta?: Record<string, unknown>;
    error?: { code: string; message: string; details?: unknown };
  };

  return {
    status: res.status,
    headers: res.headers,
    body,
  };
}

export function extractSessionCookie(res: Response): string | null {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return null;
  const match = new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`).exec(setCookie);
  return match ? `${SESSION_COOKIE_NAME}=${match[1]}` : null;
}

export function futureIsoDate(daysAhead: number): string {
  const now = new Date();
  const target = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}
