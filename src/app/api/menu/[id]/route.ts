import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { menuItemUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function serializeMenuItem<T extends { price: Prisma.Decimal | null }>(item: T) {
  return {
    ...item,
    price: item.price !== null ? Number(item.price) : null,
  };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = menuItemUpdateSchema.parse(rawBody);

    if (parsed.categoryId !== undefined) {
      const category = await prisma.menuCategory.findUnique({
        where: { id: parsed.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new AppError("NOT_FOUND", "Menu category not found", 404);
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        ...(parsed.categoryId !== undefined ? { categoryId: parsed.categoryId } : {}),
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.price !== undefined ? { price: parsed.price } : {}),
        ...(parsed.priceNote !== undefined ? { priceNote: parsed.priceNote } : {}),
        ...(parsed.currency !== undefined ? { currency: parsed.currency } : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.imageSlotKey !== undefined ? { imageSlotKey: parsed.imageSlotKey } : {}),
        ...(parsed.isAvailable !== undefined ? { isAvailable: parsed.isAvailable } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.isSpecialRecommendation !== undefined
          ? { isSpecialRecommendation: parsed.isSpecialRecommendation }
          : {}),
        ...(parsed.dietaryType !== undefined ? { dietaryType: parsed.dietaryType } : {}),
        ...(parsed.spiceLevel !== undefined ? { spiceLevel: parsed.spiceLevel } : {}),
        ...(parsed.tags !== undefined ? { tags: parsed.tags } : {}),
        ...(parsed.prepTimeMinutes !== undefined
          ? { prepTimeMinutes: parsed.prepTimeMinutes }
          : {}),
        ...(parsed.isOrderableFuture !== undefined
          ? { isOrderableFuture: parsed.isOrderableFuture }
          : {}),
        ...(parsed.displayOrder !== undefined ? { displayOrder: parsed.displayOrder } : {}),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            isFeatured: true,
            isActive: true,
          },
        },
      },
    });

    return apiOk(serializeMenuItem(updated));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    await prisma.menuItem.delete({
      where: { id },
    });

    return apiOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
