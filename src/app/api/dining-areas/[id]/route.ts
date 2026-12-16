import { NextRequest } from "next/server";
import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { optionalBooleanQuerySchema, updateDiningAreaSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const rawIncludeInactive = req.nextUrl.searchParams.get("includeInactive") ?? undefined;
    const includeInactive = optionalBooleanQuerySchema.parse(rawIncludeInactive);

    const admin = await getOptionalRequestAdmin(req);
    if (includeInactive && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to access inactive dining areas"
      );
    }

    const area = await prisma.diningArea.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!area || (!area.isActive && !(includeInactive && admin))) {
      return notFound("Dining area was not found");
    }

    return ok(area);
  } catch (error) {
    return handleRouteError(error, "GET /api/dining-areas/[id]");
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateDiningAreaSchema.parse(body);

    const existing = await prisma.diningArea.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Dining area was not found");
    }

    const updated = await prisma.diningArea.update({
      where: { id: existing.id },
      data: parsed,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/dining-areas/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.diningArea.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Dining area was not found");
    }

    await prisma.diningArea.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/dining-areas/[id]");
  }
}
