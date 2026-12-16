import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { createPromotionSchema, promotionQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniquePromotionSlug(
  title: string,
  explicitSlug?: string
): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(title) || `promo-${Date.now()}`;
  const existing = await prisma.promotion.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(2).toString("hex")}`;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = promotionQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      includeInactive: sp.get("includeInactive") ?? undefined,
      promoType: sp.get("promoType") ?? undefined,
      featured: sp.get("featured") ?? undefined,
    });

    const admin = await getOptionalRequestAdmin(req);
    if (query.includeInactive && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to include inactive promotions"
      );
    }

    const where: Prisma.PromotionWhereInput = {};
    if (!(query.includeInactive && admin)) {
      const now = new Date();
      where.isActive = true;
      where.AND = [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ];
    }

    if (query.promoType !== undefined) {
      where.promoType = query.promoType;
    }
    if (query.featured !== undefined) {
      where.isFeatured = query.featured;
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.promotion.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take: query.pageSize,
      }),
      prisma.promotion.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/promotions");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const parsed = createPromotionSchema.parse(body);

    if (parsed.startsAt && parsed.endsAt && parsed.endsAt < parsed.startsAt) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Promotion end date must be on or after the start date."
      );
    }

    const slug = await resolveUniquePromotionSlug(parsed.title, parsed.slug);

    const promo = await prisma.promotion.create({
      data: {
        title: parsed.title,
        slug,
        badgeText: parsed.badgeText ?? null,
        summary: parsed.summary,
        description: parsed.description ?? null,
        promoType: parsed.promoType,
        promoCode: parsed.promoCode ?? null,
        discountLabel: parsed.discountLabel ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        startsAt: parsed.startsAt ?? null,
        endsAt: parsed.endsAt ?? null,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        displayOrder: parsed.displayOrder,
      },
    });

    return created(promo);
  } catch (error) {
    return handleRouteError(error, "POST /api/promotions");
  }
}
