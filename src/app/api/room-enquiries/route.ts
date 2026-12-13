import { NextRequest } from "next/server";
import { AppError, apiError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { createRoomBookingEnquiry, formatUtcDateOnly } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { checkFormRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import {
  roomEnquiryCreateSchema,
  roomEnquiryQuerySchema,
} from "@/lib/validators/rooms";

export async function POST(req: NextRequest) {
  try {
    const rateLimit = checkFormRateLimit(req, "room-enquiries");
    if (!rateLimit.allowed) {
      return apiError(
        "RATE_LIMIT_EXCEEDED",
        "Too many room enquiries submitted. Please try again later.",
        429,
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = roomEnquiryCreateSchema.parse(rawBody);
    const created = await createRoomBookingEnquiry({
      roomId: parsed.roomId,
      guestName: parsed.guestName,
      contactNumber: parsed.contactNumber,
      guestEmail: parsed.guestEmail,
      checkInDate: parsed.checkInDate,
      checkOutDate: parsed.checkOutDate,
      guestsCount: parsed.guestsCount,
      specialRequirements: parsed.specialRequirements,
    });

    logger.info("Room booking enquiry submitted", {
      referenceCode: created.referenceCode,
      roomId: created.roomId,
      status: created.status,
    });

    return apiOk(created, undefined, 201, rateLimitHeaders(rateLimit));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);

    const searchParams = req.nextUrl.searchParams;
    const parsedQuery = roomEnquiryQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    const where = parsedQuery.status ? { status: parsedQuery.status } : {};
    const skip = (parsedQuery.page - 1) * parsedQuery.limit;

    const [total, rows] = await Promise.all([
      prisma.bookingEnquiry.count({ where }),
      prisma.bookingEnquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: parsedQuery.limit,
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
      }),
    ]);

    const items = rows.map((row) => ({
      ...row,
      checkInDate: formatUtcDateOnly(row.checkInDate),
      checkOutDate: formatUtcDateOnly(row.checkOutDate),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

    return apiOk(items, {
      page: parsedQuery.page,
      limit: parsedQuery.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / parsedQuery.limit)),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
