import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { hashPassword, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { adminUserCreateSchema } from "@/lib/validators/admin";

const SAFE_ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req, ["ADMIN"]);

    const users = await prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: SAFE_ADMIN_USER_SELECT,
    });

    return apiOk(
      users.map((u) => ({
        ...u,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentAdmin = await requireAdminSession(req, ["ADMIN"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = adminUserCreateSchema.parse(rawBody);
    const passwordHash = hashPassword(parsed.password);

    const created = await prisma.adminUser.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        role: parsed.role,
        isActive: parsed.isActive,
      },
      select: SAFE_ADMIN_USER_SELECT,
    });

    logger.info("Admin user created", {
      createdUserId: created.id,
      role: created.role,
      createdByAdminId: currentAdmin.id,
    });

    return apiOk(
      {
        ...created,
        lastLoginAt: created.lastLoginAt ? created.lastLoginAt.toISOString() : null,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
