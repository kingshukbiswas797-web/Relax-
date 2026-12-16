import { handleRouteError, notFound, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { moderateTestimonialSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const admin = await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = moderateTestimonialSchema.parse(body);

    const existing = await prisma.testimonial.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Testimonial was not found");
    }

    const updated = await prisma.testimonial.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined
          ? {
              status: parsed.status,
              moderatedById: admin.id,
              moderatedAt: new Date(),
            }
          : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.moderationNotes !== undefined
          ? { moderationNotes: parsed.moderationNotes }
          : {}),
      },
      select: {
        id: true,
        guestName: true,
        guestLocation: true,
        visitContext: true,
        rating: true,
        title: true,
        comment: true,
        status: true,
        isFeatured: true,
        moderationNotes: true,
        moderatedById: true,
        moderatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/testimonials/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.testimonial.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Testimonial was not found");
    }

    await prisma.testimonial.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/testimonials/[id]");
  }
}
