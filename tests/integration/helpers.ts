import { execSync } from "node:child_process";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { getTodayIstDateString } from "@/lib/booking-engine";
import { POST as loginPost } from "@/app/api/admin/auth/login/route";

declare global {
  var __relaxIntegrationSeeded: boolean | undefined;
}

export const SEED_ADMIN_EMAIL = (
  process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local"
).toLowerCase();
export const SEED_ADMIN_PASSWORD =
  process.env.SEED_ADMIN_PASSWORD || "ChangeMeAdmin!2026";

export const SEED_STAFF_EMAIL = (
  process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local"
).toLowerCase();
export const SEED_STAFF_PASSWORD =
  process.env.SEED_STAFF_PASSWORD || "ChangeMeStaff!2026";

export function runSeedScript(): void {
  const cmd = process.platform === "win32" ? "npx.cmd tsx prisma/seed.ts" : "npx tsx prisma/seed.ts";
  execSync(cmd, {
    cwd: process.cwd(),
    env: process.env,
    stdio: "pipe",
  });
  globalThis.__relaxIntegrationSeeded = true;
}

export function ensureSeededOnce(): void {
  if (!globalThis.__relaxIntegrationSeeded) {
    runSeedScript();
  }
}

export function makeNextRequest(
  pathAndQuery: string,
  options?: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    cookie?: string;
    headers?: Record<string, string>;
    formData?: FormData;
  }
): NextRequest {
  const url = pathAndQuery.startsWith("http")
    ? pathAndQuery
    : `http://127.0.0.1:3100${pathAndQuery}`;

  const headers = new Headers(options?.headers);
  if (options?.cookie) {
    headers.set("cookie", options.cookie);
  }

  let body: BodyInit | undefined;
  if (options?.formData) {
    body = options.formData;
  } else if (options?.rawBody !== undefined) {
    body = options.rawBody;
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
  } else if (options?.body !== undefined) {
    body = JSON.stringify(options.body);
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
  }

  return new NextRequest(url, {
    method: options?.method ?? "GET",
    headers,
    ...(body !== undefined ? { body } : {}),
  });
}

export function extractSessionCookie(setCookieHeader: string | null): string | null {
  if (!setCookieHeader) return null;
  const match = setCookieHeader.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (!match) return null;
  return `${SESSION_COOKIE_NAME}=${match[1]}`;
}

export async function loginAndGetCookie(
  email: string,
  password: string,
  ip = "10.99.0.1"
): Promise<string> {
  const req = makeNextRequest("/api/admin/auth/login", {
    method: "POST",
    body: { email, password },
    headers: { "x-forwarded-for": ip },
  });
  const res = await loginPost(req);
  if (res.status !== 200) {
    const json = await res.json();
    throw new Error(`Login failed (${res.status}): ${JSON.stringify(json)}`);
  }
  const cookie = extractSessionCookie(res.headers.get("set-cookie"));
  if (!cookie) {
    throw new Error("Login response did not include relax_admin_session cookie");
  }
  return cookie;
}

export function futureIstDate(daysAhead: number): string {
  const todayStr = getTodayIstDateString();
  const base = new Date(`${todayStr}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + daysAhead);
  return base.toISOString().slice(0, 10);
}

export function pastIstDate(daysAgo: number): string {
  return futureIstDate(-daysAgo);
}
