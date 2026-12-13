import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { menuCategoryCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantsInactive = searchParams.get("includeInactive") === "true";

    let includeInactive = false;
    if (wantsInactive) {
      const session = await getOptionalAdminSession(req);
      includeInactive = Boolean(session);
    }

    const categories = await prisma.menuCategory.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            items: includeInactive ? true : { where: { isAvailable: true } },
          },
        },
      },
    });

    const data = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      displayOrder: cat.displayOrder,
      isFeatured: cat.isFeatured,
      isActive: cat.isActive,
      itemCount: cat._count.items,
      _count: cat._count,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    }));

    return apiOk(data);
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

    const parsed = menuCategoryCreateSchema.parse(rawBody);
    const slug = parsed.slug ?? slugify(parsed.name, 80);

    const created = await prisma.menuCategory.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        displayOrder: parsed.displayOrder,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
      },
    });

    return apiOk(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
