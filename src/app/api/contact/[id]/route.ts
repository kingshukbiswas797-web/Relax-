import { handleRouteError, notFound, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateContactMessageSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const admin = await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateContactMessageSchema.parse(body);

    const existing = await prisma.contactMessage.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Contact message was not found");
    }

    const updated = await prisma.contactMessage.update({
      where: { id: existing.id },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.internalNotes !== undefined
          ? { internalNotes: parsed.internalNotes }
          : {}),
        handledById: admin.id,
      },
      include: {
        handledBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/contact/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.contactMessage.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Contact message was not found");
    }

    await prisma.contactMessage.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/contact/[id]");
  }
}
