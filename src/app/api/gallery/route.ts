import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createGalleryImageSchema, galleryQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = galleryQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      category: sp.get("category") ?? undefined,
      featured: sp.get("featured") ?? undefined,
      slotKey: sp.get("slotKey") ?? undefined,
      includeUnpublished: sp.get("includeUnpublished") ?? undefined,
    });

    const admin = await getOptionalRequestAdmin(req);
    if (query.includeUnpublished && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to include unpublished gallery images"
      );
    }

    const where: Prisma.GalleryImageWhereInput = {};
    if (!(query.includeUnpublished && admin)) {
      where.isPublished = true;
    }
    if (query.category !== undefined) {
      where.category = query.category;
    }
    if (query.featured !== undefined) {
      where.isFeatured = query.featured;
    }
    if (query.slotKey) {
      where.slotKey = query.slotKey;
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take: query.pageSize,
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/gallery");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAuth(req);
    const body = await req.json();
    const parsed = createGalleryImageSchema.parse(body);

    const image = await prisma.galleryImage.create({
      data: {
        title: parsed.title,
        caption: parsed.caption ?? null,
        altText: parsed.altText,
        category: parsed.category,
        slotKey: parsed.slotKey ?? null,
        imageUrl: parsed.imageUrl,
        storageProvider: parsed.storageProvider,
        storageKey: parsed.storageKey ?? null,
        aspectRatio: parsed.aspectRatio,
        width: parsed.width ?? null,
        height: parsed.height ?? null,
        isFeatured: parsed.isFeatured,
        isPublished: parsed.isPublished,
        displayOrder: parsed.displayOrder,
        uploadedById: admin.id,
      },
    });

    return created(image);
  } catch (error) {
    return handleRouteError(error, "POST /api/gallery");
  }
}
