import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { createMenuItemSchema, menuQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniqueMenuItemSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) {
    return explicitSlug;
  }
  const base = slugify(name) || `dish-${Date.now()}`;
  const existing = await prisma.menuItem.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(2).toString("hex")}`;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = menuQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      category: sp.get("category") ?? undefined,
      dietaryType: sp.get("dietaryType") ?? undefined,
      featured: sp.get("featured") ?? undefined,
      recommended: sp.get("recommended") ?? undefined,
      search: sp.get("search") ?? undefined,
      includeUnavailable: sp.get("includeUnavailable") ?? undefined,
    });

    const admin = await getOptionalRequestAdmin(req);
    if (query.includeUnavailable && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to include unavailable menu items"
      );
    }

    const includeUnavailable = Boolean(query.includeUnavailable && admin);

    const where: Prisma.MenuItemWhereInput = {};
    if (!includeUnavailable) {
      where.isAvailable = true;
    }

    if (query.category) {
      where.category = {
        ...(includeUnavailable ? {} : { isActive: true }),
        OR: [{ slug: query.category }, { id: query.category }],
      };
    } else if (!includeUnavailable) {
      where.category = { isActive: true };
    }

    if (query.dietaryType !== undefined) {
      where.dietaryType = query.dietaryType;
    }
    if (query.featured !== undefined) {
      where.isFeatured = query.featured;
    }
    if (query.recommended !== undefined) {
      where.isRecommended = query.recommended;
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        { specialTags: { has: query.search } },
      ];
    }

    const skip = (query.page - 1) * query.pageSize;

    const [items, total] = await Promise.all([
      prisma.menuItem.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        skip,
        take: query.pageSize,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              isActive: true,
            },
          },
        },
      }),
      prisma.menuItem.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/menu");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const parsed = createMenuItemSchema.parse(body);

    const category = await prisma.menuCategory.findUnique({
      where: { id: parsed.categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new AppError(404, "NOT_FOUND", "Menu category was not found");
    }

    const slug = await resolveUniqueMenuItemSlug(parsed.name, parsed.slug);

    const item = await prisma.menuItem.create({
      data: {
        categoryId: category.id,
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        priceInPaise: parsed.priceInPaise ?? null,
        currency: parsed.currency,
        priceDisplayLabel: parsed.priceDisplayLabel ?? null,
        dietaryType: parsed.dietaryType,
        specialTags: parsed.specialTags,
        spiceLevel: parsed.spiceLevel ?? null,
        isFeatured: parsed.isFeatured,
        isRecommended: parsed.isRecommended,
        isAvailable: parsed.isAvailable,
        isOrderable: parsed.isOrderable,
        prepTimeMinutes: parsed.prepTimeMinutes ?? null,
        taxRateBps: parsed.taxRateBps ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
    });

    return created(item);
  } catch (error) {
    return handleRouteError(error, "POST /api/menu");
  }
}
