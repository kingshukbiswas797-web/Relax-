import { NextRequest } from "next/server";
import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteLocalUploadIfExists } from "@/lib/storage";
import { optionalBooleanQuerySchema, updateGalleryImageSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const rawIncludeUnpublished =
      req.nextUrl.searchParams.get("includeUnpublished") ?? undefined;
    const includeUnpublished = optionalBooleanQuerySchema.parse(rawIncludeUnpublished);

    const admin = await getOptionalRequestAdmin(req);
    if (includeUnpublished && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to access unpublished gallery images"
      );
    }

    const image = await prisma.galleryImage.findUnique({
      where: { id },
    });

    if (!image || (!image.isPublished && !(includeUnpublished && admin))) {
      return notFound("Gallery image was not found");
    }

    return ok(image);
  } catch (error) {
    return handleRouteError(error, "GET /api/gallery/[id]");
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateGalleryImageSchema.parse(body);

    const existing = await prisma.galleryImage.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Gallery image was not found");
    }

    const updated = await prisma.galleryImage.update({
      where: { id: existing.id },
      data: parsed,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/gallery/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;

    const existing = await prisma.galleryImage.findUnique({
      where: { id },
      select: {
        id: true,
        storageProvider: true,
        storageKey: true,
      },
    });

    if (!existing) {
      return notFound("Gallery image was not found");
    }

    await prisma.galleryImage.delete({
      where: { id: existing.id },
    });

    if (existing.storageProvider === "LOCAL" && existing.storageKey) {
      await deleteLocalUploadIfExists(existing.storageKey);
    }

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/gallery/[id]");
  }
}
