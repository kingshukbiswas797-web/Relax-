import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updatePromotionSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updatePromotionSchema.parse(body);

    const existing = await prisma.promotion.findUnique({
      where: { id },
      select: { id: true, startsAt: true, endsAt: true },
    });

    if (!existing) {
      return notFound("Promotion was not found");
    }

    const effectiveStartsAt =
      parsed.startsAt !== undefined ? parsed.startsAt : existing.startsAt;
    const effectiveEndsAt =
      parsed.endsAt !== undefined ? parsed.endsAt : existing.endsAt;

    if (
      effectiveStartsAt &&
      effectiveEndsAt &&
      effectiveEndsAt < effectiveStartsAt
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Promotion end date must be on or after the start date."
      );
    }

    const updated = await prisma.promotion.update({
      where: { id: existing.id },
      data: parsed,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/promotions/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;

    const existing = await prisma.promotion.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Promotion was not found");
    }

    await prisma.promotion.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/promotions/[id]");
  }
}
