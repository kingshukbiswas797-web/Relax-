import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { galleryCreateSchema, galleryQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      rawParams[key] = value;
    });

    const query = galleryQuerySchema.parse(rawParams);

    let includeInactive = false;
    if (query.includeInactive === "true") {
      const session = await getOptionalAdminSession(req);
      includeInactive = Boolean(session);
    }

    const where: Prisma.GalleryImageWhereInput = {
      ...(includeInactive ? {} : { isActive: true }),
      ...(query.category ? { category: query.category } : {}),
      ...(query.featured !== undefined ? { isFeatured: query.featured === "true" } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take: query.limit,
        select: {
          id: true,
          title: true,
          altText: true,
          caption: true,
          category: true,
          imageUrl: true,
          storageKey: true,
          imageSlotKey: true,
          aspectRatio: true,
          width: true,
          height: true,
          isFeatured: true,
          isActive: true,
          displayOrder: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return apiOk(items, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = galleryCreateSchema.parse(rawBody);

    const created = await prisma.galleryImage.create({
      data: {
        title: parsed.title,
        altText: parsed.altText,
        caption: parsed.caption ?? null,
        category: parsed.category,
        imageUrl: parsed.imageUrl,
        storageKey: parsed.storageKey ?? null,
        imageSlotKey: parsed.imageSlotKey ?? null,
        aspectRatio: parsed.aspectRatio,
        width: parsed.width ?? null,
        height: parsed.height ?? null,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        displayOrder: parsed.displayOrder,
        uploadedByAdminId: session.id,
      },
    });

    return apiOk(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
