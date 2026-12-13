import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import {
  checkRoomDateAvailability,
  formatUtcDateOnly,
  parseStrictDateOnly,
} from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import {
  roomAvailabilityCheckQuerySchema,
  roomAvailabilityPutSchema,
} from "@/lib/validators";

export const dynamic = "force-dynamic";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_AVAILABILITY_RANGE_DAYS = 60;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);

    const query = roomAvailabilityCheckQuerySchema.parse({
      checkIn: searchParams.get("checkIn") ?? "",
      checkOut: searchParams.get("checkOut") ?? "",
    });

    const result = await checkRoomDateAvailability({
      roomId: id,
      checkInDateStr: query.checkIn,
      checkOutDateStr: query.checkOut,
    });

    return apiOk(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    const { id } = await params;

    const room = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!room) {
      throw new AppError("NOT_FOUND", "Room not found", 404);
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = roomAvailabilityPutSchema.parse(rawBody);

    const targetDateMap = new Map<string, Date>();

    if (parsed.dates && parsed.dates.length > 0) {
      for (const dateStr of parsed.dates) {
        const dt = parseStrictDateOnly(dateStr, "dates");
        targetDateMap.set(formatUtcDateOnly(dt), dt);
      }
    }

    if (parsed.startDate && parsed.endDate) {
      const start = parseStrictDateOnly(parsed.startDate, "startDate");
      const end = parseStrictDateOnly(parsed.endDate, "endDate");

      if (end < start) {
        throw new AppError(
          "INVALID_DATE_RANGE",
          "endDate must be on or after startDate",
          400
        );
      }

      const daySpan = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1;
      if (daySpan > MAX_AVAILABILITY_RANGE_DAYS) {
        throw new AppError(
          "INVALID_DATE_RANGE",
          `Availability range cannot exceed ${MAX_AVAILABILITY_RANGE_DAYS} days per update`,
          400
        );
      }

      for (let i = 0; i < daySpan; i += 1) {
        const dt = new Date(start.getTime() + i * MS_PER_DAY);
        targetDateMap.set(formatUtcDateOnly(dt), dt);
      }
    }

    const dates = Array.from(targetDateMap.values());
    if (dates.length === 0) {
      throw new AppError("VALIDATION_ERROR", "At least one valid date is required", 400);
    }

    const updated = await prisma.$transaction(
      dates.map((date) =>
        prisma.roomAvailability.upsert({
          where: {
            roomId_date: {
              roomId: id,
              date,
            },
          },
          update: {
            status: parsed.status,
            unitsAvailable: parsed.unitsAvailable ?? null,
            notes: parsed.notes ?? null,
            updatedByAdminId: session.id,
          },
          create: {
            roomId: id,
            date,
            status: parsed.status,
            unitsAvailable: parsed.unitsAvailable ?? null,
            notes: parsed.notes ?? null,
            updatedByAdminId: session.id,
          },
        })
      )
    );

    const formatted = updated.map((row) => ({
      id: row.id,
      roomId: row.roomId,
      date: formatUtcDateOnly(row.date),
      status: row.status,
      unitsAvailable: row.unitsAvailable,
      notes: row.notes,
      updatedByAdminId: row.updatedByAdminId,
      updatedAt: row.updatedAt,
    }));

    return apiOk(formatted);
  } catch (err) {
    return handleApiError(err);
  }
}
