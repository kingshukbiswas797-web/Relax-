import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { testimonialModerateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = testimonialModerateSchema.parse(rawBody);

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.moderatorNotes !== undefined
          ? { moderatorNotes: parsed.moderatorNotes }
          : {}),
        moderatedByAdminId: session.id,
        moderatedAt: new Date(),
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
    await requireAdminSession(req, ["ADMIN"]);
    const { id } = await params;

    await prisma.testimonial.delete({
      where: { id },
    });

    return apiOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
