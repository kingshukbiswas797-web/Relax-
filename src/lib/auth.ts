import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { AdminRole } from "@prisma/client";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { AppError } from "./api-response";
import { prisma } from "./db";
import { getAuthSecret } from "./env";

export const SESSION_COOKIE_NAME = "relax_admin_session";
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

export interface SessionPayload {
  sub: string;
  role: AdminRole;
  tv: number;
  iat: number;
  exp: number;
}

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const actualBuf = scryptSync(password, salt, 64);
    if (expectedBuf.length !== actualBuf.length) {
      return false;
    }
    return timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

function signEncodedPayload(encodedPayload: string): string {
  return createHmac("sha256", getAuthSecret()).update(encodedPayload).digest("base64url");
}

export function signSessionToken(input: {
  sub: string;
  role: AdminRole;
  tv: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: input.sub,
    role: input.role,
    tv: input.tv,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signEncodedPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx === token.length - 1) {
    return null;
  }

  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig || providedSig.includes(".")) {
    return null;
  }

  const expectedSig = signEncodedPayload(encoded);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== "string" ||
      !parsed.sub ||
      (parsed.role !== "ADMIN" && parsed.role !== "STAFF") ||
      typeof parsed.tv !== "number" ||
      !Number.isInteger(parsed.tv) ||
      typeof parsed.iat !== "number" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) {
      return null;
    }

    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function parseCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx).trim();
    if (key === name) {
      const value = pair.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

async function getTokenFromRequestOrHeaders(req?: Request): Promise<string | null> {
  if (req) {
    return parseCookieFromHeader(req.headers.get("cookie"), SESSION_COOKIE_NAME);
  }
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function getOptionalAdminSession(req?: Request): Promise<AuthenticatedAdmin | null> {
  const token = await getTokenFromRequestOrHeaders(req);
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const admin = await prisma.adminUser.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      tokenVersion: true,
    },
  });

  if (!admin || !admin.isActive || admin.tokenVersion !== payload.tv) {
    return null;
  }

  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
}

export async function requireAdminSession(
  req?: Request,
  allowedRoles: AdminRole[] = ["ADMIN", "STAFF"]
): Promise<AuthenticatedAdmin> {
  const token = await getTokenFromRequestOrHeaders(req);
  if (!token) {
    throw new AppError("UNAUTHORIZED", "Authentication required", 401);
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    throw new AppError("UNAUTHORIZED", "Invalid or expired session", 401);
  }

  const admin = await prisma.adminUser.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      tokenVersion: true,
    },
  });

  if (!admin || !admin.isActive || admin.tokenVersion !== payload.tv) {
    throw new AppError("UNAUTHORIZED", "Session is no longer valid", 401);
  }

  if (!allowedRoles.includes(admin.role)) {
    throw new AppError("FORBIDDEN", "You do not have permission to perform this action", 403);
  }

  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
}
