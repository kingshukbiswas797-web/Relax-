import { NextRequest } from "next/server";
import { AppError, apiError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import {
  createTableReservationEnquiry,
  formatUtcDateOnly,
} from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { checkFormRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import {
  tableReservationCreateSchema,
  tableReservationQuerySchema,
} from "@/lib/validators/dining";

export async function POST(req: NextRequest) {
  try {
    const rateLimit = checkFormRateLimit(req, "reservations");
    if (!rateLimit.allowed) {
      return apiError(
        "RATE_LIMIT_EXCEEDED",
        "Too many reservation enquiries submitted. Please try again later.",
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

    const parsed = tableReservationCreateSchema.parse(rawBody);
    const created = await createTableReservationEnquiry({
      diningAreaId: parsed.diningAreaId,
      guestName: parsed.guestName,
      contactNumber: parsed.contactNumber,
      guestEmail: parsed.guestEmail,
      preferredDate: parsed.preferredDate,
      preferredTime: parsed.preferredTime,
      guestsCount: parsed.guestsCount,
      additionalRequests: parsed.additionalRequests,
    });

    logger.info("Table reservation enquiry submitted", {
      referenceCode: created.referenceCode,
      diningAreaId: created.diningAreaId,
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
    const parsedQuery = tableReservationQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    const where = parsedQuery.status ? { status: parsedQuery.status } : {};
    const skip = (parsedQuery.page - 1) * parsedQuery.limit;

    const [total, rows] = await Promise.all([
      prisma.tableReservationEnquiry.count({ where }),
      prisma.tableReservationEnquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: parsedQuery.limit,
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
      }),
    ]);

    const items = rows.map((row) => ({
      ...row,
      preferredDate: formatUtcDateOnly(row.preferredDate),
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
