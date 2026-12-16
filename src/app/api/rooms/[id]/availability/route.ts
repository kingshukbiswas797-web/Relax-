import { NextRequest } from "next/server";
import { AppError, handleRouteError, notFound, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import {
  checkRoomAvailabilityRange,
  formatDateOnlyUTC,
  getTodayIST,
  parseDateOnlyUTC,
} from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { upsertRoomAvailabilitySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function addDaysIso(isoDate: string, days: number): string {
  const start = parseDateOnlyUTC(isoDate).getTime();
  return new Date(start + days * MS_PER_DAY).toISOString().slice(0, 10);
}

function enumerateInclusiveDates(startIso: string, endIso: string): string[] {
  const startMs = parseDateOnlyUTC(startIso).getTime();
  const endMs = parseDateOnlyUTC(endIso).getTime();
  if (endMs < startMs) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "endDate must be on or after startDate."
    );
  }
  const dayCount = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  if (dayCount > 90) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Availability updates are limited to 90 days per request."
    );
  }

  const dates: string[] = [];
  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    dates.push(new Date(ms).toISOString().slice(0, 10));
  }
  return dates;
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const admin = await getOptionalRequestAdmin(req);

    const room = await prisma.room.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!room || (!room.isActive && !admin)) {
      return notFound("Room category was not found");
    }

    const sp = req.nextUrl.searchParams;
    const rawCheckIn = sp.get("checkIn")?.trim() || undefined;
    const rawCheckOut = sp.get("checkOut")?.trim() || undefined;

    if ((rawCheckIn && !rawCheckOut) || (!rawCheckIn && rawCheckOut)) {
      throw new AppError(
        400,
        "INVALID_DATE",
        "Both checkIn and checkOut query parameters are required."
      );
    }

    const checkIn = rawCheckIn ?? getTodayIST();
    const checkOut = rawCheckOut ?? addDaysIso(checkIn, 14);

    const result = await checkRoomAvailabilityRange(room.id, checkIn, checkOut);

    if (!admin) {
      return ok({
        roomId: result.roomId,
        checkIn: result.checkIn,
        checkOut: result.checkOut,
        nights: result.nights,
        status: result.status,
        minAvailableUnits: result.minAvailableUnits,
        unavailableDates: result.unavailableDates,
        dailyRows: result.dailyRows.map((row) => ({
          date: row.date,
          status: row.status,
          availableUnits: row.availableUnits,
          overridePriceInPaise: row.overridePriceInPaise,
        })),
      });
    }

    return ok(result);
  } catch (error) {
    return handleRouteError(error, "GET /api/rooms/[id]/availability");
  }
}

export async function PUT(req: Request, context: RouteContext) {
  try {
    await requireAuth(req);
    const { id } = await context.params;

    const room = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!room) {
      return notFound("Room category was not found");
    }

    const body = await req.json();
    const parsed = upsertRoomAvailabilitySchema.parse(body);

    const entries =
      "entries" in parsed
        ? parsed.entries.map((entry) => ({
            date: parseDateOnlyUTC(entry.date),
            status: entry.status,
            availableUnits: entry.availableUnits ?? null,
            overridePriceInPaise: entry.overridePriceInPaise ?? null,
            notes: entry.notes ?? null,
          }))
        : enumerateInclusiveDates(parsed.startDate, parsed.endDate).map((dateIso) => ({
            date: parseDateOnlyUTC(dateIso),
            status: parsed.status,
            availableUnits: parsed.availableUnits ?? null,
            overridePriceInPaise: parsed.overridePriceInPaise ?? null,
            notes: parsed.notes ?? null,
          }));

    const upsertedRows = await prisma.$transaction(
      entries.map((entry) =>
        prisma.roomAvailability.upsert({
          where: {
            roomId_date: {
              roomId: room.id,
              date: entry.date,
            },
          },
          update: {
            status: entry.status,
            availableUnits: entry.availableUnits,
            overridePriceInPaise: entry.overridePriceInPaise,
            notes: entry.notes,
          },
          create: {
            roomId: room.id,
            date: entry.date,
            status: entry.status,
            availableUnits: entry.availableUnits,
            overridePriceInPaise: entry.overridePriceInPaise,
            notes: entry.notes,
          },
        })
      )
    );

    return ok({
      roomId: room.id,
      updatedCount: upsertedRows.length,
      rows: upsertedRows.map((row) => ({
        id: row.id,
        date: formatDateOnlyUTC(row.date),
        status: row.status,
        availableUnits: row.availableUnits,
        overridePriceInPaise: row.overridePriceInPaise,
        notes: row.notes,
      })),
    });
  } catch (error) {
    return handleRouteError(error, "PUT /api/rooms/[id]/availability");
  }
}
