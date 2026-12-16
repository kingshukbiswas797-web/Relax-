import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { AdminRole } from "@prisma/client";
import { AppError } from "@/lib/api-response";
import { prisma } from "@/lib/db";
import { getAuthSecret } from "@/lib/env";

export const SESSION_COOKIE_NAME = "relax_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export type SessionTokenPayload = {
  sub: string;
  email: string;
  name: string;
  role: AdminRole;
};

export type AuthenticatedAdmin = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
};

function getSigningKey(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function signSessionToken(
  payload: SessionTokenPayload
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSigningKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningKey(), {
      algorithms: ["HS256"],
    });

    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const email = typeof payload.email === "string" ? payload.email : "";
    const name = typeof payload.name === "string" ? payload.name : "";
    const role = payload.role;

    if (!sub || !email || (role !== "ADMIN" && role !== "STAFF")) {
      return null;
    }

    return { sub, email, name, role };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

function extractCookieTokenFromHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === SESSION_COOKIE_NAME) {
      const value = part.slice(eqIndex + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

function extractTokenFromRequest(req: NextRequest | Request): string | null {
  if ("cookies" in req && typeof req.cookies?.get === "function") {
    const cookieValue = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieValue) return cookieValue;
  }
  return extractCookieTokenFromHeader(req.headers.get("cookie"));
}

async function resolveActiveAdminFromToken(
  token: string | null
): Promise<AuthenticatedAdmin | null> {
  if (!token) return null;
  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const admin = await prisma.adminUser.findUnique({
    where: { id: verified.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!admin || !admin.isActive) {
    return null;
  }

  return admin;
}

export async function getSessionAdmin(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  return resolveActiveAdminFromToken(token);
}

export async function getOptionalRequestAdmin(
  req: NextRequest | Request
): Promise<AuthenticatedAdmin | null> {
  const token = extractTokenFromRequest(req);
  return resolveActiveAdminFromToken(token);
}

export async function requireAuth(
  req: NextRequest | Request,
  allowedRoles?: readonly AdminRole[]
): Promise<AuthenticatedAdmin> {
  const admin = await getOptionalRequestAdmin(req);
  if (!admin) {
    throw new AppError(401, "UNAUTHORIZED", "Valid admin authentication is required");
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(admin.role)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Your account role does not have permission for this action"
    );
  }

  return admin;
}

export async function requireServerSession(
  allowedRoles?: readonly AdminRole[]
): Promise<AuthenticatedAdmin> {
  const admin = await getSessionAdmin();
  if (!admin) {
    throw new AppError(401, "UNAUTHORIZED", "Valid admin authentication is required");
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(admin.role)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Your account role does not have permission for this action"
    );
  }

  return admin;
}

export async function requireServerActionAuth(
  allowedRoles?: readonly AdminRole[]
): Promise<AuthenticatedAdmin> {
  return requireServerSession(allowedRoles);
}

export async function authenticateAdminCredentials(
  emailInput: string,
  password: string
): Promise<{
  admin: AuthenticatedAdmin;
  token: string;
}> {
  const normalizedEmail = emailInput.trim().toLowerCase();
  const record = await prisma.adminUser.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!record) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const passwordValid = await verifyPassword(password, record.passwordHash);
  if (!passwordValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (!record.isActive) {
    throw new AppError(
      403,
      "ACCOUNT_DISABLED",
      "This staff account has been deactivated. Contact an administrator."
    );
  }

  await prisma.adminUser.update({
    where: { id: record.id },
    data: { lastLoginAt: new Date() },
  });

  const admin: AuthenticatedAdmin = {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    isActive: record.isActive,
  };

  const token = await signSessionToken({
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  return { admin, token };
}
