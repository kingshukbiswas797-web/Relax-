import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { contactUpdateSchema } from "@/lib/validators/content";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await context.params;
    const messageId = id.trim();
    if (!messageId) {
      throw new AppError("VALIDATION_ERROR", "Contact message ID is required", 400);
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

    const parsed = contactUpdateSchema.parse(rawBody);
    const hasInternalNotes = Object.prototype.hasOwnProperty.call(rawBody, "internalNotes");

    if (parsed.status === undefined && !hasInternalNotes) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Provide at least status or internalNotes to update",
        400
      );
    }

    const updated = await prisma.contactMessage.update({
      where: { id: messageId },
      data: {
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(hasInternalNotes ? { internalNotes: parsed.internalNotes } : {}),
        handledByAdminId: admin.id,
      },
      select: {
        id: true,
        referenceCode: true,
        senderName: true,
        contactNumber: true,
        email: true,
        subject: true,
        message: true,
        status: true,
        internalNotes: true,
        handledByAdminId: true,
        createdAt: true,
        updatedAt: true,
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

    logger.info("Contact message updated", {
      messageId: updated.id,
      status: updated.status,
      adminId: admin.id,
    });

    return apiOk({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
