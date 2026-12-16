import {
  AppError,
  handleRouteError,
  notFound,
  ok,
} from "@/lib/api-response";
import { hashPassword, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateAdminUserSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const currentAdmin = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const body = await req.json();
    const parsed = updateAdminUserSchema.parse(body);

    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!target) {
      return notFound("Admin user was not found");
    }

    if (target.id === currentAdmin.id) {
      if (parsed.isActive === false) {
        throw new AppError(
          409,
          "CONFLICT",
          "You cannot deactivate your own administrator account."
        );
      }
      if (parsed.role !== undefined && parsed.role !== "ADMIN") {
        throw new AppError(
          409,
          "CONFLICT",
          "You cannot demote your own administrator role."
        );
      }
    }

    const willStopBeingActiveAdmin =
      target.role === "ADMIN" &&
      target.isActive &&
      ((parsed.isActive !== undefined && parsed.isActive === false) ||
        (parsed.role !== undefined && parsed.role !== "ADMIN"));

    if (willStopBeingActiveAdmin) {
      const otherActiveAdmins = await prisma.adminUser.count({
        where: {
          role: "ADMIN",
          isActive: true,
          id: { not: target.id },
        },
      });
      if (otherActiveAdmins === 0) {
        throw new AppError(
          409,
          "CONFLICT",
          "Cannot deactivate or demote the last active administrator."
        );
      }
    }

    const updateData: {
      name?: string;
      email?: string;
      passwordHash?: string;
      role?: "ADMIN" | "STAFF";
      isActive?: boolean;
    } = {};

    if (parsed.name !== undefined) updateData.name = parsed.name;
    if (parsed.email !== undefined) updateData.email = parsed.email;
    if (parsed.role !== undefined) updateData.role = parsed.role;
    if (parsed.isActive !== undefined) updateData.isActive = parsed.isActive;
    if (parsed.password !== undefined) {
      updateData.passwordHash = await hashPassword(parsed.password);
    }

    const updated = await prisma.adminUser.update({
      where: { id: target.id },
      data: updateData,
      select: ADMIN_USER_SELECT,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/admin/users/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    const currentAdmin = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!target) {
      return notFound("Admin user was not found");
    }

    if (target.id === currentAdmin.id) {
      throw new AppError(
        409,
        "CONFLICT",
        "You cannot delete your own administrator account."
      );
    }

    if (target.role === "ADMIN" && target.isActive) {
      const otherActiveAdmins = await prisma.adminUser.count({
        where: {
          role: "ADMIN",
          isActive: true,
          id: { not: target.id },
        },
      });
      if (otherActiveAdmins === 0) {
        throw new AppError(
          409,
          "CONFLICT",
          "Cannot delete the last active administrator."
        );
      }
    }

    await prisma.adminUser.delete({
      where: { id: target.id },
    });

    return ok({ id: target.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/admin/users/[id]");
  }
}
