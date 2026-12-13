import { randomBytes } from "node:crypto";
import type { AvailabilityStatus } from "@prisma/client";
import { AppError } from "./api-response";
import { prisma } from "./db";
import {
  sanitizeMultilineText,
  sanitizePhone,
  sanitizeText,
} from "./sanitize";

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_STAY_NIGHTS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getTodayIstDateString(now: Date = new Date()): string {
  // en-CA formats reliably as YYYY-MM-DD in the specified timezone
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function parseStrictDateOnly(dateStr: string, fieldName = "date"): Date {
  const trimmed = dateStr.trim();
  if (!DATE_ONLY_REGEX.test(trimmed)) {
    throw new AppError(
      "INVALID_DATE",
      `${fieldName} must be a valid YYYY-MM-DD date`,
      400
    );
  }

  const [yStr, mStr, dStr] = trimmed.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw new AppError(
      "INVALID_DATE",
      `${fieldName} is not a real calendar date`,
      400
    );
  }

  return utcDate;
}

export function formatUtcDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function generateReferenceCode(prefix: "RM" | "TB" | "CT"): string {
  const todayCompact = getTodayIstDateString().replace(/-/g, "");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `RLX-${prefix}-${todayCompact}-${suffix}`;
}

export interface RoomAvailabilityCheckResult {
  available: boolean;
  reason?: string;
  blockedDates: string[];
}

export async function checkRoomDateAvailability(input: {
  roomId: string;
  checkInDateStr: string;
  checkOutDateStr: string;
}): Promise<RoomAvailabilityCheckResult> {
  const checkIn = parseStrictDateOnly(input.checkInDateStr, "checkInDate");
  const checkOut = parseStrictDateOnly(input.checkOutDateStr, "checkOutDate");

  const todayIst = getTodayIstDateString();
  if (input.checkInDateStr < todayIst) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      "Check-in date cannot be in the past",
      400
    );
  }

  if (checkOut <= checkIn) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      "Check-out date must be after check-in date",
      400
    );
  }

  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY);
  if (nights > MAX_STAY_NIGHTS) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      `Stay enquiries are limited to ${MAX_STAY_NIGHTS} nights per request`,
      400
    );
  }

  const room = await prisma.room.findUnique({
    where: { id: input.roomId },
    select: {
      id: true,
      name: true,
      isAvailable: true,
      maxOccupancy: true,
    },
  });

  if (!room) {
    throw new AppError("NOT_FOUND", "Selected room was not found", 404);
  }

  if (!room.isAvailable) {
    return {
      available: false,
      reason: "This room category is currently not accepting enquiries.",
      blockedDates: [],
    };
  }

  const records = await prisma.roomAvailability.findMany({
    where: {
      roomId: room.id,
      date: {
        gte: checkIn,
        lt: checkOut,
      },
    },
    orderBy: { date: "asc" },
    select: {
      date: true,
      status: true,
      unitsAvailable: true,
    },
  });

  const blockingStatuses: AvailabilityStatus[] = ["BOOKED", "BLOCKED"];
  const blockedDates = records
    .filter(
      (rec) =>
        blockingStatuses.includes(rec.status) ||
        (rec.unitsAvailable !== null && rec.unitsAvailable === 0)
    )
    .map((rec) => formatUtcDateOnly(rec.date));

  if (blockedDates.length > 0) {
    return {
      available: false,
      reason: "Selected dates include unavailable or booked nights.",
      blockedDates,
    };
  }

  return {
    available: true,
    blockedDates: [],
  };
}

export interface CreateRoomEnquiryInput {
  roomId?: string | null;
  guestName: string;
  contactNumber: string;
  guestEmail?: string | null;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  specialRequirements?: string | null;
}

export async function createRoomBookingEnquiry(input: CreateRoomEnquiryInput) {
  const guestName = sanitizeText(input.guestName, 120);
  const normalizedPhone = sanitizePhone(input.contactNumber);
  if (!normalizedPhone) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Please provide a valid 10 to 15 digit contact number",
      400
    );
  }

  const guestEmail = input.guestEmail ? sanitizeText(input.guestEmail, 160) : null;
  const specialRequirements = input.specialRequirements
    ? sanitizeMultilineText(input.specialRequirements, 1000)
    : null;

  const checkIn = parseStrictDateOnly(input.checkInDate, "checkInDate");
  const checkOut = parseStrictDateOnly(input.checkOutDate, "checkOutDate");
  const todayIst = getTodayIstDateString();

  if (input.checkInDate < todayIst) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      "Check-in date cannot be in the past",
      400
    );
  }

  if (checkOut <= checkIn) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      "Check-out date must be after check-in date",
      400
    );
  }

  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY);
  if (nights > MAX_STAY_NIGHTS) {
    throw new AppError(
      "INVALID_DATE_RANGE",
      `Stay enquiries are limited to ${MAX_STAY_NIGHTS} nights per request`,
      400
    );
  }

  if (!Number.isInteger(input.guestsCount) || input.guestsCount < 1) {
    throw new AppError("VALIDATION_ERROR", "Guests count must be at least 1", 400);
  }

  const roomId = input.roomId?.trim() || null;

  if (roomId) {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: {
        id: true,
        isAvailable: true,
        maxOccupancy: true,
      },
    });

    if (!room) {
      throw new AppError("NOT_FOUND", "Selected room was not found", 404);
    }

    if (!room.isAvailable) {
      throw new AppError(
        "ROOM_UNAVAILABLE",
        "Selected room is currently unavailable for enquiries",
        409
      );
    }

    if (room.maxOccupancy !== null && input.guestsCount > room.maxOccupancy) {
      throw new AppError(
        "MAX_OCCUPANCY_EXCEEDED",
        `Selected room accommodates up to ${room.maxOccupancy} guests`,
        400
      );
    }

    const blockingRecords = await prisma.roomAvailability.findMany({
      where: {
        roomId,
        date: {
          gte: checkIn,
          lt: checkOut,
        },
        OR: [{ status: { in: ["BOOKED", "BLOCKED"] } }, { unitsAvailable: 0 }],
      },
      select: { date: true },
    });

    if (blockingRecords.length > 0) {
      throw new AppError(
        "DATES_UNAVAILABLE",
        "One or more dates in your selected range are unavailable",
        409,
        {
          blockedDates: blockingRecords.map((r) => formatUtcDateOnly(r.date)),
        }
      );
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const duplicate = await tx.bookingEnquiry.findFirst({
      where: {
        contactNumber: normalizedPhone,
        roomId,
        status: { in: ["PENDING", "CONTACTED"] },
        createdAt: { gte: since },
        checkInDate: { lt: checkOut },
        checkOutDate: { gt: checkIn },
      },
      select: {
        id: true,
        referenceCode: true,
        status: true,
      },
    });

    if (duplicate) {
      throw new AppError(
        "DUPLICATE_ENQUIRY",
        `An active enquiry (${duplicate.referenceCode}) already exists for these dates`,
        409,
        { existingReferenceCode: duplicate.referenceCode }
      );
    }

    // Re-verify room availability inside the transaction
    if (roomId) {
      const blocking = await tx.roomAvailability.findFirst({
        where: {
          roomId,
          date: {
            gte: checkIn,
            lt: checkOut,
          },
          OR: [{ status: { in: ["BOOKED", "BLOCKED"] } }, { unitsAvailable: 0 }],
        },
        select: { date: true },
      });
      if (blocking) {
        throw new AppError(
          "DATES_UNAVAILABLE",
          "One or more dates in your selected range are unavailable",
          409
        );
      }
    }

    return tx.bookingEnquiry.create({
      data: {
        referenceCode: generateReferenceCode("RM"),
        roomId,
        guestName,
        contactNumber: normalizedPhone,
        guestEmail,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guestsCount: input.guestsCount,
        specialRequirements,
        status: "PENDING",
        sourceChannel: "WEB",
      },
      select: {
        id: true,
        referenceCode: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        guestsCount: true,
        roomId: true,
        createdAt: true,
      },
    });
  });

  return {
    id: created.id,
    referenceCode: created.referenceCode,
    status: created.status,
    checkInDate: formatUtcDateOnly(created.checkInDate),
    checkOutDate: formatUtcDateOnly(created.checkOutDate),
    guestsCount: created.guestsCount,
    roomId: created.roomId,
    createdAt: created.createdAt.toISOString(),
  };
}

export interface CreateTableReservationInput {
  diningAreaId?: string | null;
  guestName: string;
  contactNumber: string;
  guestEmail?: string | null;
  preferredDate: string;
  preferredTime: string;
  guestsCount: number;
  additionalRequests?: string | null;
}

export async function createTableReservationEnquiry(
  input: CreateTableReservationInput
) {
  const guestName = sanitizeText(input.guestName, 120);
  const normalizedPhone = sanitizePhone(input.contactNumber);
  if (!normalizedPhone) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Please provide a valid 10 to 15 digit contact number",
      400
    );
  }

  const guestEmail = input.guestEmail ? sanitizeText(input.guestEmail, 160) : null;
  const preferredTime = sanitizeText(input.preferredTime, 40);
  const additionalRequests = input.additionalRequests
    ? sanitizeMultilineText(input.additionalRequests, 1000)
    : null;

  const preferredDate = parseStrictDateOnly(input.preferredDate, "preferredDate");
  const todayIst = getTodayIstDateString();
  if (input.preferredDate < todayIst) {
    throw new AppError(
      "INVALID_DATE",
      "Preferred reservation date cannot be in the past",
      400
    );
  }

  if (!Number.isInteger(input.guestsCount) || input.guestsCount < 1) {
    throw new AppError("VALIDATION_ERROR", "Guests count must be at least 1", 400);
  }

  const diningAreaId = input.diningAreaId?.trim() || null;

  if (diningAreaId) {
    const area = await prisma.diningArea.findUnique({
      where: { id: diningAreaId },
      select: { id: true, isActive: true },
    });

    if (!area) {
      throw new AppError("NOT_FOUND", "Selected dining area was not found", 404);
    }

    if (!area.isActive) {
      throw new AppError(
        "DINING_AREA_INACTIVE",
        "Selected dining area is currently inactive",
        409
      );
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const duplicate = await tx.tableReservationEnquiry.findFirst({
      where: {
        contactNumber: normalizedPhone,
        diningAreaId,
        preferredDate,
        preferredTime,
        status: { in: ["PENDING", "CONTACTED"] },
      },
      select: {
        id: true,
        referenceCode: true,
      },
    });

    if (duplicate) {
      throw new AppError(
        "DUPLICATE_RESERVATION",
        `An active reservation enquiry (${duplicate.referenceCode}) already exists for this date and time`,
        409,
        { existingReferenceCode: duplicate.referenceCode }
      );
    }

    return tx.tableReservationEnquiry.create({
      data: {
        referenceCode: generateReferenceCode("TB"),
        diningAreaId,
        guestName,
        contactNumber: normalizedPhone,
        guestEmail,
        preferredDate,
        preferredTime,
        guestsCount: input.guestsCount,
        additionalRequests,
        status: "PENDING",
      },
      select: {
        id: true,
        referenceCode: true,
        status: true,
        diningAreaId: true,
        preferredDate: true,
        preferredTime: true,
        guestsCount: true,
        createdAt: true,
      },
    });
  });

  return {
    id: created.id,
    referenceCode: created.referenceCode,
    status: created.status,
    diningAreaId: created.diningAreaId,
    preferredDate: formatUtcDateOnly(created.preferredDate),
    preferredTime: created.preferredTime,
    guestsCount: created.guestsCount,
    createdAt: created.createdAt.toISOString(),
  };
}
