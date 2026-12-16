import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { createDiningAreaSchema, optionalBooleanQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniqueDiningAreaSlug(
  name: string,
  explicitSlug?: string
): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `dining-area-${Date.now()}`;
  const existing = await prisma.diningArea.findUnique({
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
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to include inactive dining areas"
      );
    }

    const areas = await prisma.diningArea.findMany({
      where: includeInactive && admin ? undefined : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    return ok(areas);
  } catch (error) {
    return handleRouteError(error, "GET /api/dining-areas");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const parsed = createDiningAreaSchema.parse(body);

    const slug = await resolveUniqueDiningAreaSlug(parsed.name, parsed.slug);

    const area = await prisma.diningArea.create({
      data: {
        name: parsed.name,
        slug,
        areaType: parsed.areaType,
        shortTagline: parsed.shortTagline ?? null,
        description: parsed.description ?? null,
        highlights: parsed.highlights,
        capacity: parsed.capacity ?? null,
        minPartySize: parsed.minPartySize ?? null,
        maxPartySize: parsed.maxPartySize ?? null,
        isAirConditioned: parsed.isAirConditioned,
        isReservable: parsed.isReservable,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
    });

    return created(area);
  } catch (error) {
    return handleRouteError(error, "POST /api/dining-areas");
  }
}
