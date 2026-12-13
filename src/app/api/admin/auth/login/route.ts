import { NextRequest } from "next/server";
import { AppError, apiError, apiOk, handleApiError } from "@/lib/api-response";
import {
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { checkLoginRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validators/admin";

export async function POST(req: NextRequest) {
  try {
    const rateLimit = checkLoginRateLimit(req);
    if (!rateLimit.allowed) {
      return apiError(
        "RATE_LIMIT_EXCEEDED",
        "Too many login attempts. Please try again later.",
        429,
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = adminLoginSchema.parse(rawBody);

    const admin = await prisma.adminUser.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        passwordHash: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (!admin || !admin.isActive || !verifyPassword(parsed.password, admin.passwordHash)) {
      logger.warn("Failed admin login attempt", { email: parsed.email });
      return apiError(
        "INVALID_CREDENTIALS",
        "Invalid email or password",
        401,
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
      select: { id: true },
    });

    const token = signSessionToken({
      sub: admin.id,
      role: admin.role,
      tv: admin.tokenVersion,
    });

    const profile = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };

    const res = apiOk(profile, undefined, 200, rateLimitHeaders(rateLimit));
    setSessionCookie(res, token);

    logger.info("Admin login succeeded", { adminId: admin.id, role: admin.role });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
