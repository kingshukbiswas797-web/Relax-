import { NextRequest } from "next/server";
import {
  AppError,
  conflict,
  handleRouteError,
  notFound,
  ok,
} from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { optionalBooleanQuerySchema, updateMenuCategorySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const rawIncludeInactive = req.nextUrl.searchParams.get("includeInactive") ?? undefined;
    const includeInactive = optionalBooleanQuerySchema.parse(rawIncludeInactive);

    const admin = await getOptionalRequestAdmin(req);
    if (includeInactive && !admin) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required to access inactive categories");
    }

    const category = await prisma.menuCategory.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        _count: {
          select: {
            items: includeInactive && admin ? true : { where: { isAvailable: true } },
          },
        },
      },
    });

    if (!category || (!category.isActive && !(includeInactive && admin))) {
      return notFound("Menu category was not found");
    }

    return ok(category);
  } catch (error) {
    return handleRouteError(error, "GET /api/categories/[id]");
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateMenuCategorySchema.parse(body);

    const existing = await prisma.menuCategory.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Menu category was not found");
    }

    const updated = await prisma.menuCategory.update({
      where: { id: existing.id },
      data: parsed,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/categories/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.menuCategory.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: { items: true },
        },
      },
    });

    if (!existing) {
      return notFound("Menu category was not found");
    }

    if (existing._count.items > 0) {
      return conflict(
        "Cannot delete a menu category that still contains menu items. Reassign or remove its items first."
      );
    }

    await prisma.menuCategory.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/categories/[id]");
  }
}
