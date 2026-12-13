import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { diningAreaCreateSchema } from "@/lib/validators";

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

    const areas = await prisma.diningArea.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    return apiOk(areas);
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

    const parsed = diningAreaCreateSchema.parse(rawBody);
    const slug = parsed.slug ?? slugify(parsed.name, 80);

    const created = await prisma.diningArea.create({
      data: {
        name: parsed.name,
        slug,
        areaType: parsed.areaType,
        description: parsed.description,
        capacity: parsed.capacity ?? null,
        seatingNotes: parsed.seatingNotes ?? null,
        features: parsed.features,
        imageUrl: parsed.imageUrl ?? null,
        imageSlotKey: parsed.imageSlotKey ?? null,
        isAc: parsed.isAc,
        isActive: parsed.isActive,
        displayOrder: parsed.displayOrder,
      },
    });

    return apiOk(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
