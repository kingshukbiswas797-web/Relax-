import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { createMenuCategorySchema, optionalBooleanQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniqueCategorySlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) {
    return explicitSlug;
  }
  const base = slugify(name) || `category-${Date.now()}`;
  const existing = await prisma.menuCategory.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(2).toString("hex")}`;
}

export async function GET(req: NextRequest) {
  try {
    const rawIncludeInactive = req.nextUrl.searchParams.get("includeInactive") ?? undefined;
    const includeInactive = optionalBooleanQuerySchema.parse(rawIncludeInactive);

    const admin = await getOptionalRequestAdmin(req);
    if (includeInactive && !admin) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required to include inactive categories");
    }

    const categories = await prisma.menuCategory.findMany({
      where: includeInactive && admin ? undefined : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            items: includeInactive && admin ? true : { where: { isAvailable: true } },
          },
        },
      },
    });

    return ok(categories);
  } catch (error) {
    return handleRouteError(error, "GET /api/categories");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const parsed = createMenuCategorySchema.parse(body);

    const slug = await resolveUniqueCategorySlug(parsed.name, parsed.slug);

    const category = await prisma.menuCategory.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
    });

    return created(category);
  } catch (error) {
    return handleRouteError(error, "POST /api/categories");
  }
}
