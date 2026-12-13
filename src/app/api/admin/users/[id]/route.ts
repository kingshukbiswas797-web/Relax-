import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { hashPassword, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { adminUserUpdateSchema } from "@/lib/validators/admin";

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await requireAdminSession(req, ["ADMIN"]);
    const { id } = await context.params;
    const targetId = id.trim();
    if (!targetId) {
      throw new AppError("VALIDATION_ERROR", "Admin user ID is required", 400);
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = adminUserUpdateSchema.parse(rawBody);

    if (
      parsed.name === undefined &&
      parsed.email === undefined &&
      parsed.password === undefined &&
      parsed.role === undefined &&
      parsed.isActive === undefined
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Provide at least one field to update",
        400
      );
    }

    if (targetId === currentAdmin.id) {
      if (parsed.isActive === false) {
        throw new AppError(
          "SELF_DEACTIVATION_FORBIDDEN",
          "You cannot deactivate your own admin account",
          400
        );
      }
      if (parsed.role !== undefined && parsed.role !== "ADMIN") {
        throw new AppError(
          "SELF_DEMOTION_FORBIDDEN",
          "You cannot demote your own admin role",
          400
        );
      }
    }

    const existing = await prisma.adminUser.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!existing) {
      throw new AppError("NOT_FOUND", "Admin user was not found", 404);
    }

    const shouldRevokeSessions =
      parsed.password !== undefined ||
      (parsed.role !== undefined && parsed.role !== existing.role) ||
      (parsed.isActive !== undefined && parsed.isActive !== existing.isActive);

    const updated = await prisma.adminUser.update({
      where: { id: targetId },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.email !== undefined ? { email: parsed.email } : {}),
        ...(parsed.password !== undefined
          ? { passwordHash: hashPassword(parsed.password) }
          : {}),
        ...(parsed.role !== undefined ? { role: parsed.role } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(shouldRevokeSessions ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: SAFE_ADMIN_USER_SELECT,
    });

    logger.info("Admin user updated", {
      targetUserId: updated.id,
      updatedByAdminId: currentAdmin.id,
      sessionsRevoked: shouldRevokeSessions,
    });

    return apiOk({
      ...updated,
      lastLoginAt: updated.lastLoginAt ? updated.lastLoginAt.toISOString() : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
