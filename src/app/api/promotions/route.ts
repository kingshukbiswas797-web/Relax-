import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { promotionCreateSchema, promotionQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniquePromotionSlug(baseTitle: string): Promise<string> {
  const base = slugify(baseTitle, 72);
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.promotion.findUnique({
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

    const query = promotionQuerySchema.parse(rawParams);

    let includeInactive = false;
    if (query.includeInactive === "true") {
      const session = await getOptionalAdminSession(req);
      includeInactive = Boolean(session);
    }

    const now = new Date();
    const where: Prisma.PromotionWhereInput = includeInactive
      ? {}
      : {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
          ],
        };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.promotion.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take: query.limit,
      }),
      prisma.promotion.count({ where }),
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
    await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = promotionCreateSchema.parse(rawBody);

    if (parsed.startsAt && parsed.endsAt && parsed.endsAt < parsed.startsAt) {
      throw new AppError(
        "INVALID_DATE_RANGE",
        "Promotion end date must be on or after start date",
        400
      );
    }

    const slug = parsed.slug ?? (await resolveUniquePromotionSlug(parsed.title));

    const created = await prisma.promotion.create({
      data: {
        title: parsed.title,
        slug,
        subtitle: parsed.subtitle ?? null,
        description: parsed.description,
        badgeText: parsed.badgeText ?? null,
        promotionType: parsed.promotionType,
        imageUrl: parsed.imageUrl ?? null,
        ctaLabel: parsed.ctaLabel ?? null,
        ctaHref: parsed.ctaHref ?? null,
        startsAt: parsed.startsAt ?? null,
        endsAt: parsed.endsAt ?? null,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        displayOrder: parsed.displayOrder,
      },
    });

    return apiOk(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
