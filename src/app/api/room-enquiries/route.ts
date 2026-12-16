import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  created,
  handleRouteError,
  ok,
  rateLimited,
} from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { createRoomBookingEnquiry, formatDateOnlyUTC } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { getRateLimitConfig } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createRoomEnquirySchema, roomEnquiryQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const sp = req.nextUrl.searchParams;
    const query = roomEnquiryQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      status: sp.get("status") ?? undefined,
    });

    const where: Prisma.BookingEnquiryWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.bookingEnquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: query.pageSize,
        include: {
          room: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          handledBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.bookingEnquiry.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/room-enquiries");
  }
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const { formMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("room_enquiry", clientIp, formMax, windowMs);
    if (!rl.allowed) {
      return rateLimited(rl.retryAfterSeconds);
    }

    const body = await req.json();
    const parsed = createRoomEnquirySchema.parse(body);

    const { enquiry, availabilityStatus } = await createRoomBookingEnquiry(
      parsed,
      clientIp
    );

    return created({
      id: enquiry.id,
      enquiryReference: enquiry.enquiryReference,
      roomId: enquiry.roomId,
      guestName: enquiry.guestName,
      guestEmail: enquiry.guestEmail,
      guestPhone: enquiry.guestPhone,
      checkInDate: formatDateOnlyUTC(enquiry.checkInDate),
      checkOutDate: formatDateOnlyUTC(enquiry.checkOutDate),
      adultsCount: enquiry.adultsCount,
      childrenCount: enquiry.childrenCount,
      roomsRequested: enquiry.roomsRequested,
      specialRequests: enquiry.specialRequests,
      estimatedTotalInPaise: enquiry.estimatedTotalInPaise,
      currency: enquiry.currency,
      status: enquiry.status,
      availabilityStatus,
      createdAt: enquiry.createdAt,
    });
  } catch (error) {
    return handleRouteError(error, "POST /api/room-enquiries");
  }
}
