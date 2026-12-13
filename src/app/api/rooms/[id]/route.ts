import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { roomUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function serializeRoom<T extends { pricePerNight: Prisma.Decimal | null }>(room: T) {
  return {
    ...room,
    pricePerNight: room.pricePerNight !== null ? Number(room.pricePerNight) : null,
  };
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const room = await prisma.room.findUnique({
      where: { id },
    });

    if (!room) {
      throw new AppError("NOT_FOUND", "Room not found", 404);
    }

    if (!room.isAvailable) {
      const session = await getOptionalAdminSession(req);
      if (!session) {
        throw new AppError("NOT_FOUND", "Room not found", 404);
      }
    }

    return apiOk(serializeRoom(room));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = roomUpdateSchema.parse(rawBody);

    const updated = await prisma.room.update({
      where: { id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.roomNumber !== undefined ? { roomNumber: parsed.roomNumber } : {}),
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.isAc !== undefined ? { isAc: parsed.isAc } : {}),
        ...(parsed.bedConfiguration !== undefined
          ? { bedConfiguration: parsed.bedConfiguration }
          : {}),
        ...(parsed.maxOccupancy !== undefined ? { maxOccupancy: parsed.maxOccupancy } : {}),
        ...(parsed.totalUnits !== undefined ? { totalUnits: parsed.totalUnits } : {}),
        ...(parsed.facilities !== undefined ? { facilities: parsed.facilities } : {}),
        ...(parsed.photos !== undefined ? { photos: parsed.photos } : {}),
        ...(parsed.imageSlotKey !== undefined ? { imageSlotKey: parsed.imageSlotKey } : {}),
        ...(parsed.pricePerNight !== undefined ? { pricePerNight: parsed.pricePerNight } : {}),
        ...(parsed.priceNote !== undefined ? { priceNote: parsed.priceNote } : {}),
        ...(parsed.isAvailable !== undefined ? { isAvailable: parsed.isAvailable } : {}),
        ...(parsed.availabilityNote !== undefined
          ? { availabilityNote: parsed.availabilityNote }
          : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.displayOrder !== undefined ? { displayOrder: parsed.displayOrder } : {}),
      },
    });

    return apiOk(serializeRoom(updated));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    await prisma.room.delete({
      where: { id },
    });

    return apiOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
