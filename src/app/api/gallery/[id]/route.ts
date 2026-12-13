import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { galleryUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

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

    const parsed = galleryUpdateSchema.parse(rawBody);

    const updated = await prisma.galleryImage.update({
      where: { id },
      data: {
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.altText !== undefined ? { altText: parsed.altText } : {}),
        ...(parsed.caption !== undefined ? { caption: parsed.caption } : {}),
        ...(parsed.category !== undefined ? { category: parsed.category } : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.storageKey !== undefined ? { storageKey: parsed.storageKey } : {}),
        ...(parsed.imageSlotKey !== undefined ? { imageSlotKey: parsed.imageSlotKey } : {}),
        ...(parsed.aspectRatio !== undefined ? { aspectRatio: parsed.aspectRatio } : {}),
        ...(parsed.width !== undefined ? { width: parsed.width } : {}),
        ...(parsed.height !== undefined ? { height: parsed.height } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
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

    await prisma.galleryImage.delete({
      where: { id },
    });

    return apiOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
