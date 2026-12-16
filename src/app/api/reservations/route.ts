import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  created,
  handleRouteError,
  ok,
  rateLimited,
} from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import {
  createTableReservationEnquiry,
  formatDateOnlyUTC,
} from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { getRateLimitConfig } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createTableReservationSchema,
  reservationQuerySchema,
} from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const sp = req.nextUrl.searchParams;
    const query = reservationQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      status: sp.get("status") ?? undefined,
    });

    const where: Prisma.TableReservationEnquiryWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.tableReservationEnquiry.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: query.pageSize,
        include: {
          diningArea: {
            select: {
              id: true,
              name: true,
              slug: true,
              areaType: true,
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
      prisma.tableReservationEnquiry.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/reservations");
  }
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const { formMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("table_reservation", clientIp, formMax, windowMs);
    if (!rl.allowed) {
      return rateLimited(rl.retryAfterSeconds);
    }

    const body = await req.json();
    const parsed = createTableReservationSchema.parse(body);

    const reservation = await createTableReservationEnquiry(parsed, clientIp);

    return created({
      id: reservation.id,
      enquiryReference: reservation.enquiryReference,
      diningAreaId: reservation.diningAreaId,
      guestName: reservation.guestName,
      guestEmail: reservation.guestEmail,
      guestPhone: reservation.guestPhone,
      reservationDate: formatDateOnlyUTC(reservation.reservationDate),
      preferredTimeSlot: reservation.preferredTimeSlot,
      partySize: reservation.partySize,
      occasion: reservation.occasion,
      specialRequests: reservation.specialRequests,
      status: reservation.status,
      createdAt: reservation.createdAt,
    });
  } catch (error) {
    return handleRouteError(error, "POST /api/reservations");
  }
}
