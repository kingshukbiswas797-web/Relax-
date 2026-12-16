import { NextRequest } from "next/server";
import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { checkRoomAvailabilityRange, validateStayDateRange } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { optionalBooleanQuerySchema, updateRoomSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const sp = req.nextUrl.searchParams;
    const includeInactive = optionalBooleanQuerySchema.parse(
      sp.get("includeInactive") ?? undefined
    );

    const admin = await getOptionalRequestAdmin(req);
    if (includeInactive && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to access inactive rooms"
      );
    }

    const checkIn = sp.get("checkIn")?.trim() || undefined;
    const checkOut = sp.get("checkOut")?.trim() || undefined;

    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      throw new AppError(
        400,
        "INVALID_DATE",
        "Both checkIn and checkOut query parameters are required when checking room availability."
      );
    }

    if (checkIn && checkOut) {
      validateStayDateRange(checkIn, checkOut);
    }

    const room = await prisma.room.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!room || (!room.isActive && !(includeInactive && admin))) {
      return notFound("Room category was not found");
    }

    if (checkIn && checkOut) {
      const range = await checkRoomAvailabilityRange(room.id, checkIn, checkOut);
      return ok({
        ...room,
        availabilitySummary: {
          checkIn: range.checkIn,
          checkOut: range.checkOut,
          nights: range.nights,
          status: range.status,
          minAvailableUnits: range.minAvailableUnits,
          unavailableDates: range.unavailableDates,
        },
      });
    }

    return ok(room);
  } catch (error) {
    return handleRouteError(error, "GET /api/rooms/[id]");
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateRoomSchema.parse(body);

    const existing = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Room category was not found");
    }

    const updated = await prisma.room.update({
      where: { id: existing.id },
      data: parsed,
    });

    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/rooms/[id]");
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return notFound("Room category was not found");
    }

    await prisma.room.delete({
      where: { id: existing.id },
    });

    return ok({ id: existing.id, deleted: true });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/rooms/[id]");
  }
}
