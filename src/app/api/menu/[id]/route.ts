import { NextRequest } from "next/server";
import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { optionalBooleanQuerySchema, updateMenuItemSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const rawIncludeUnavailable =
      req.nextUrl.searchParams.get("includeUnavailable") ?? undefined;
    const includeUnavailable = optionalBooleanQuerySchema.parse(rawIncludeUnavailable);

    const admin = await getOptionalRequestAdmin(req);
    if (includeUnavailable && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to access unavailable menu items"
      );
    }

    const item = await prisma.menuItem.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
    });

    if (
      !item ||
      ((!item.isAvailable || !item.category.isActive) && !(includeUnavailable && admin))
    ) {
      return notFound("Menu item was not found");
    }

    return ok(item);
  } catch (error) {
    return handleRouteError(error, "GET /api/menu/[id]");
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateMenuItemSchema.parse(body);

    const existing = await prisma.menuItem.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Menu item was not found");
    }

    if (parsed.categoryId !== undefined) {
      const category = await prisma.menuCategory.findUnique({
        where: { id: parsed.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new AppError(404, "NOT_FOUND", "Target menu category was not found");
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id: existing.id },
      data: parsed,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/menu/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;

    const existing = await prisma.menuItem.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Menu item was not found");
    }

    await prisma.menuItem.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/menu/[id]");
  }
}
