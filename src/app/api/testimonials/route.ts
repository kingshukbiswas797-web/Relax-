import type { Prisma } from "@prisma/client";
import { AppError, apiError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkFormRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { testimonialCreateSchema, testimonialQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      rawParams[key] = value;
    });

    const query = testimonialQuerySchema.parse(rawParams);

    const wantsAdminModeration =
      query.scope === "all" || query.status !== undefined;

    let isAdminAuthorized = false;
    if (wantsAdminModeration) {
      const session = await getOptionalAdminSession(req);
      isAdminAuthorized = Boolean(session);
    }

    const where: Prisma.TestimonialWhereInput = {};

    if (isAdminAuthorized) {
      if (query.status) {
        where.status = query.status;
      }
      // If scope=all and no status filter, return all statuses
    } else {
      where.status = "APPROVED";
    }

    if (query.featured !== undefined) {
      where.isFeatured = query.featured === "true";
    }

    const skip = (query.page - 1) * query.limit;

    const select: Prisma.TestimonialSelect = isAdminAuthorized
      ? {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          comment: true,
          status: true,
          isFeatured: true,
          userId: true,
          moderatedByAdminId: true,
          moderatedAt: true,
          moderatorNotes: true,
          createdAt: true,
          updatedAt: true,
        }
      : {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          comment: true,
          status: true,
          isFeatured: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, total] = await Promise.all([
      prisma.testimonial.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        skip,
        take: query.limit,
        select,
      }),
      prisma.testimonial.count({ where }),
    ]);

    return apiOk(items, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const rateLimit = checkFormRateLimit(req, "testimonials");
    const rlHeaders = rateLimitHeaders(rateLimit);

    if (!rateLimit.allowed) {
      return apiError(
        "RATE_LIMITED",
        "Too many review submissions. Please try again later.",
        429,
        undefined,
        rlHeaders
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = testimonialCreateSchema.parse(rawBody);

    const created = await prisma.testimonial.create({
      data: {
        guestName: parsed.guestName,
        guestLocation: parsed.guestLocation ?? null,
        visitContext: parsed.visitContext ?? null,
        rating: parsed.rating ?? null,
        comment: parsed.comment,
        status: "PENDING",
        isFeatured: false,
      },
      select: {
        id: true,
        guestName: true,
        guestLocation: true,
        visitContext: true,
        rating: true,
        comment: true,
        status: true,
        isFeatured: true,
        createdAt: true,
      },
    });

    return apiOk(created, undefined, 201, rlHeaders);
  } catch (err) {
    return handleApiError(err);
  }
}
