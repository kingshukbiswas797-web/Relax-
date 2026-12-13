import { NextRequest } from "next/server";
import { AppError, apiError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { generateReferenceCode } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { checkFormRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import {
  contactCreateSchema,
  contactQuerySchema,
} from "@/lib/validators/content";

export async function POST(req: NextRequest) {
  try {
    const rateLimit = checkFormRateLimit(req, "contact");
    if (!rateLimit.allowed) {
      return apiError(
        "RATE_LIMIT_EXCEEDED",
        "Too many messages submitted. Please try again later.",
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

    const parsed = contactCreateSchema.parse(rawBody);

    const created = await prisma.contactMessage.create({
      data: {
        referenceCode: generateReferenceCode("CT"),
        senderName: parsed.senderName,
        contactNumber: parsed.contactNumber,
        email: parsed.email,
        subject: parsed.subject,
        message: parsed.message,
        status: "PENDING",
      },
      select: {
        id: true,
        referenceCode: true,
        senderName: true,
        subject: true,
        status: true,
        createdAt: true,
      },
    });

    logger.info("Contact message submitted", {
      referenceCode: created.referenceCode,
      status: created.status,
    });

    return apiOk(
      {
        ...created,
        createdAt: created.createdAt.toISOString(),
      },
      undefined,
      201,
      rateLimitHeaders(rateLimit)
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);

    const searchParams = req.nextUrl.searchParams;
    const parsedQuery = contactQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    const where = parsedQuery.status ? { status: parsedQuery.status } : {};
    const skip = (parsedQuery.page - 1) * parsedQuery.limit;

    const [total, rows] = await Promise.all([
      prisma.contactMessage.count({ where }),
      prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: parsedQuery.limit,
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
      }),
    ]);

    const items = rows.map((row) => ({
      ...row,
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
