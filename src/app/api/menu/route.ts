import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { menuItemCreateSchema, menuQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function serializeMenuItem<T extends { price: Prisma.Decimal | null }>(item: T) {
  return {
    ...item,
    price: item.price !== null ? Number(item.price) : null,
  };
}

async function resolveUniqueMenuSlug(baseName: string): Promise<string> {
  const base = slugify(baseName, 90);
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.menuItem.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      rawParams[key] = value;
    });

    const query = menuQuerySchema.parse(rawParams);

    let includeUnavailable = false;
    if (query.includeUnavailable === "true") {
      const session = await getOptionalAdminSession(req);
      includeUnavailable = Boolean(session);
    }

    const where: Prisma.MenuItemWhereInput = {};

    if (!includeUnavailable) {
      where.isAvailable = true;
    }

    if (query.category) {
      where.category = {
        slug: query.category,
        ...(includeUnavailable ? {} : { isActive: true }),
      };
    } else if (!includeUnavailable) {
      where.category = { isActive: true };
    }

    if (query.dietary) {
      where.dietaryType = query.dietary;
    }

    if (query.featured !== undefined) {
      where.isFeatured = query.featured === "true";
    }

    if (query.special !== undefined) {
      where.isSpecialRecommendation = query.special === "true";
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { tags: { has: query.search } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.menuItem.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        skip,
        take: query.limit,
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
      }),
      prisma.menuItem.count({ where }),
    ]);

    return apiOk(items.map(serializeMenuItem), {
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
    await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = menuItemCreateSchema.parse(rawBody);

    const category = await prisma.menuCategory.findUnique({
      where: { id: parsed.categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new AppError("NOT_FOUND", "Menu category not found", 404);
    }

    const slug = parsed.slug ?? (await resolveUniqueMenuSlug(parsed.name));

    const created = await prisma.menuItem.create({
      data: {
        categoryId: parsed.categoryId,
        name: parsed.name,
        slug,
        description: parsed.description,
        price: parsed.price,
        priceNote: parsed.priceNote ?? null,
        currency: parsed.currency,
        imageUrl: parsed.imageUrl ?? null,
        imageSlotKey: parsed.imageSlotKey ?? null,
        isAvailable: parsed.isAvailable,
        isFeatured: parsed.isFeatured,
        isSpecialRecommendation: parsed.isSpecialRecommendation,
        dietaryType: parsed.dietaryType,
        spiceLevel: parsed.spiceLevel ?? null,
        tags: parsed.tags,
        prepTimeMinutes: parsed.prepTimeMinutes ?? null,
        isOrderableFuture: parsed.isOrderableFuture,
        displayOrder: parsed.displayOrder,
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

    return apiOk(serializeMenuItem(created), undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
