import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  AppError,
  created,
  handleRouteError,
  ok,
  rateLimited,
} from "@/lib/api-response";
import { getOptionalRequestAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRateLimitConfig } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createTestimonialSchema, testimonialQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function getApprovedStats() {
  const grouped = await prisma.testimonial.groupBy({
    by: ["rating"],
    where: { status: "APPROVED" },
    _count: { _all: true },
  });

  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let totalApproved = 0;
  let weightedSum = 0;

  for (const row of grouped) {
    const count = row._count._all;
    if (row.rating >= 1 && row.rating <= 5) {
      const key = row.rating as 1 | 2 | 3 | 4 | 5;
      breakdown[key] = count;
      totalApproved += count;
      weightedSum += row.rating * count;
    }
  }

  return {
    totalApproved,
    averageRating:
      totalApproved === 0
        ? null
        : Number((weightedSum / totalApproved).toFixed(2)),
    breakdown,
  };
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const query = testimonialQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      status: sp.get("status") ?? undefined,
      featured: sp.get("featured") ?? undefined,
    });

    const admin = await getOptionalRequestAdmin(req);

    if (query.status !== undefined && query.status !== "APPROVED" && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to query non-approved testimonials"
      );
    }

    const where: Prisma.TestimonialWhereInput = {};
    if (!admin) {
      where.status = "APPROVED";
    } else if (query.status && query.status !== "ALL") {
      where.status = query.status;
    }

    if (query.featured !== undefined) {
      where.isFeatured = query.featured;
    }

    const skip = (query.page - 1) * query.pageSize;

    const [items, total, stats] = await Promise.all([
      prisma.testimonial.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        skip,
        take: query.pageSize,
        select: admin
          ? {
              id: true,
              guestName: true,
              guestLocation: true,
              visitContext: true,
              rating: true,
              title: true,
              comment: true,
              status: true,
              isFeatured: true,
              moderationNotes: true,
              moderatedById: true,
              moderatedAt: true,
              createdAt: true,
              updatedAt: true,
              moderatedBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            }
          : {
              id: true,
              guestName: true,
              guestLocation: true,
              visitContext: true,
              rating: true,
              title: true,
              comment: true,
              status: true,
              isFeatured: true,
              createdAt: true,
              updatedAt: true,
            },
      }),
      prisma.testimonial.count({ where }),
      getApprovedStats(),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      stats,
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/testimonials");
  }
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const { formMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("testimonial", clientIp, formMax, windowMs);
    if (!rl.allowed) {
      return rateLimited(rl.retryAfterSeconds);
    }

    const body = await req.json();
    const parsed = createTestimonialSchema.parse(body);

    const testimonial = await prisma.testimonial.create({
      data: {
        userId: null,
        guestName: parsed.guestName,
        guestLocation: parsed.guestLocation ?? null,
        visitContext: parsed.visitContext ?? null,
        rating: parsed.rating,
        title: parsed.title ?? null,
        comment: parsed.comment,
        status: "PENDING",
        isFeatured: false,
        moderationNotes: null,
        moderatedById: null,
        moderatedAt: null,
        ipAddress: clientIp || null,
      },
      select: {
        id: true,
        guestName: true,
        guestLocation: true,
        visitContext: true,
        rating: true,
        title: true,
        comment: true,
        status: true,
        isFeatured: true,
        createdAt: true,
      },
    });

    return created(testimonial);
  } catch (error) {
    return handleRouteError(error, "POST /api/testimonials");
  }
}
