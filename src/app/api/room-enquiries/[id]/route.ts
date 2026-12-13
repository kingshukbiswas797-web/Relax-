import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { formatUtcDateOnly } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { roomEnquiryUpdateSchema } from "@/lib/validators/rooms";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await context.params;
    const enquiryId = id.trim();
    if (!enquiryId) {
      throw new AppError("VALIDATION_ERROR", "Enquiry ID is required", 400);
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

    const parsed = roomEnquiryUpdateSchema.parse(rawBody);
    const hasInternalNotes = Object.prototype.hasOwnProperty.call(rawBody, "internalNotes");

    if (parsed.status === undefined && !hasInternalNotes) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Provide at least status or internalNotes to update",
        400
      );
    }

    const updated = await prisma.bookingEnquiry.update({
      where: { id: enquiryId },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(hasInternalNotes ? { internalNotes: parsed.internalNotes } : {}),
        handledByAdminId: admin.id,
      },
      select: {
        id: true,
        referenceCode: true,
        roomId: true,
        guestName: true,
        contactNumber: true,
        guestEmail: true,
        checkInDate: true,
        checkOutDate: true,
        guestsCount: true,
        specialRequirements: true,
        status: true,
        internalNotes: true,
        handledByAdminId: true,
        sourceChannel: true,
        createdAt: true,
        updatedAt: true,
        room: {
          select: {
            id: true,
            name: true,
            slug: true,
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

    logger.info("Room booking enquiry updated", {
      enquiryId: updated.id,
      status: updated.status,
      adminId: admin.id,
    });

    return apiOk({
      ...updated,
      checkInDate: formatUtcDateOnly(updated.checkInDate),
      checkOutDate: formatUtcDateOnly(updated.checkOutDate),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
