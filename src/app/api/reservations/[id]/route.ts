import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { formatUtcDateOnly } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { tableReservationUpdateSchema } from "@/lib/validators/dining";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await context.params;
    const reservationId = id.trim();
    if (!reservationId) {
      throw new AppError("VALIDATION_ERROR", "Reservation ID is required", 400);
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      throw new AppError("VALIDATION_ERROR", "Request body must be a JSON object", 400);
    }

    const parsed = tableReservationUpdateSchema.parse(rawBody);
    const hasInternalNotes = Object.prototype.hasOwnProperty.call(rawBody, "internalNotes");

    if (parsed.status === undefined && !hasInternalNotes) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Provide at least status or internalNotes to update",
        400
      );
    }

    const updated = await prisma.tableReservationEnquiry.update({
      where: { id: reservationId },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(hasInternalNotes ? { internalNotes: parsed.internalNotes } : {}),
        handledByAdminId: admin.id,
      },
      select: {
        id: true,
        referenceCode: true,
        diningAreaId: true,
        guestName: true,
        contactNumber: true,
        guestEmail: true,
        preferredDate: true,
        preferredTime: true,
        guestsCount: true,
        additionalRequests: true,
        status: true,
        internalNotes: true,
        handledByAdminId: true,
        createdAt: true,
        updatedAt: true,
        diningArea: {
          select: {
            id: true,
            name: true,
            slug: true,
            areaType: true,
          },
        },
        handledByAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    logger.info("Table reservation enquiry updated", {
      reservationId: updated.id,
      status: updated.status,
      adminId: admin.id,
    });

    return apiOk({
      ...updated,
      preferredDate: formatUtcDateOnly(updated.preferredDate),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
