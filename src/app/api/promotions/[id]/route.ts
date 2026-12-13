import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { promotionUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    const existing = await prisma.promotion.findUnique({
      where: { id },
      select: { id: true, startsAt: true, endsAt: true },
    });

    if (!existing) {
      throw new AppError("NOT_FOUND", "Promotion not found", 404);
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = promotionUpdateSchema.parse(rawBody);

    const nextStartsAt =
      parsed.startsAt !== undefined ? parsed.startsAt : existing.startsAt;
    const nextEndsAt = parsed.endsAt !== undefined ? parsed.endsAt : existing.endsAt;

    if (nextStartsAt && nextEndsAt && nextEndsAt < nextStartsAt) {
      throw new AppError(
        "INVALID_DATE_RANGE",
        "Promotion end date must be on or after start date",
        400
      );
    }

    const updated = await prisma.promotion.update({
      where: { id },
      data: {
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.subtitle !== undefined ? { subtitle: parsed.subtitle } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.badgeText !== undefined ? { badgeText: parsed.badgeText } : {}),
        ...(parsed.promotionType !== undefined
          ? { promotionType: parsed.promotionType }
          : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.ctaLabel !== undefined ? { ctaLabel: parsed.ctaLabel } : {}),
        ...(parsed.ctaHref !== undefined ? { ctaHref: parsed.ctaHref } : {}),
        ...(parsed.startsAt !== undefined ? { startsAt: parsed.startsAt } : {}),
        ...(parsed.endsAt !== undefined ? { endsAt: parsed.endsAt } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.displayOrder !== undefined ? { displayOrder: parsed.displayOrder } : {}),
      },
    });

    return apiOk(updated);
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

    await prisma.promotion.delete({
      where: { id },
    });

    return apiOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
