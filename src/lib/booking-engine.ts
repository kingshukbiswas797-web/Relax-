import crypto from "node:crypto";
import {
  Prisma,
  type AvailabilityStatus,
  type BookingEnquiry,
  type TableReservationEnquiry,
} from "@prisma/client";
import { AppError } from "@/lib/api-response";
import { prisma } from "@/lib/db";
import {
  normalizeEmail,
  normalizePhoneForDedupe,
  sanitizeNullableText,
  sanitizeText,
} from "@/lib/sanitize";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_STAY_NIGHTS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type RoomRangeAvailabilityStatus =
  | "AVAILABLE"
  | "LIMITED"
  | "UNAVAILABLE"
  | "UNCONFIGURED";

export type RoomDailyAvailabilityRow = {
  date: string;
  status: AvailabilityStatus;
  availableUnits: number | null;
  overridePriceInPaise: number | null;
  notes: string | null;
};

export type RoomAvailabilitySummary = {
  checkIn: string;
  checkOut: string;
  nights: number;
  status: RoomRangeAvailabilityStatus;
  minAvailableUnits: number | null;
  unavailableDates: string[];
};

export type RoomAvailabilityRangeResult = RoomAvailabilitySummary & {
  roomId: string;
  dailyRows: RoomDailyAvailabilityRow[];
};

export function getTodayIST(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseDateOnlyUTC(isoDate: string): Date {
  const trimmed = isoDate.trim();
  if (!isValidIsoDate(trimmed)) {
    throw new AppError(400, "INVALID_DATE", `Invalid calendar date: ${isoDate}`);
  }
  return new Date(`${trimmed}T00:00:00.000Z`);
}

export function formatDateOnlyUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function calculateNights(checkInIso: string, checkOutIso: string): number {
  const start = parseDateOnlyUTC(checkInIso).getTime();
  const end = parseDateOnlyUTC(checkOutIso).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}

export function enumerateDateRange(checkInIso: string, checkOutIso: string): string[] {
  const startMs = parseDateOnlyUTC(checkInIso).getTime();
  const endMs = parseDateOnlyUTC(checkOutIso).getTime();
  const dates: string[] = [];
  for (let ms = startMs; ms < endMs; ms += MS_PER_DAY) {
    dates.push(new Date(ms).toISOString().slice(0, 10));
  }
  return dates;
}

export function validateStayDateRange(
  checkInIso: string,
  checkOutIso: string
): { checkInDate: Date; checkOutDate: Date; checkIn: string; checkOut: string; nights: number } {
  if (!isValidIsoDate(checkInIso) || !isValidIsoDate(checkOutIso)) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "Check-in and check-out dates must be valid YYYY-MM-DD calendar dates."
    );
  }

  const checkIn = checkInIso.trim();
  const checkOut = checkOutIso.trim();
  const todayIST = getTodayIST();

  if (checkIn < todayIST) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "Check-in date cannot be in the past (IST)."
    );
  }

  const nights = calculateNights(checkIn, checkOut);
  if (nights <= 0) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "Check-out date must be after check-in date."
    );
  }

  if (nights > MAX_STAY_NIGHTS) {
    throw new AppError(
      400,
      "INVALID_DATE",
      `Stay duration cannot exceed ${MAX_STAY_NIGHTS} nights per enquiry.`
    );
  }

  return {
    checkInDate: parseDateOnlyUTC(checkIn),
    checkOutDate: parseDateOnlyUTC(checkOut),
    checkIn,
    checkOut,
    nights,
  };
}

export function validateReservationDateIST(dateIso: string): {
  reservationDate: Date;
  dateStr: string;
} {
  if (!isValidIsoDate(dateIso)) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "Reservation date must be a valid YYYY-MM-DD calendar date."
    );
  }

  const dateStr = dateIso.trim();
  const todayIST = getTodayIST();
  if (dateStr < todayIST) {
    throw new AppError(
      400,
      "INVALID_DATE",
      "Reservation date cannot be in the past (IST)."
    );
  }

  return {
    reservationDate: parseDateOnlyUTC(dateStr),
    dateStr,
  };
}

export async function checkRoomAvailabilityRange(
  roomId: string,
  checkInIso: string,
  checkOutIso: string,
  roomsRequested = 1
): Promise<RoomAvailabilityRangeResult> {
  const { checkInDate, checkOutDate, checkIn, checkOut, nights } =
    validateStayDateRange(checkInIso, checkOutIso);

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: {
      id: true,
      totalUnits: true,
      isActive: true,
    },
  });

  if (!room) {
    throw new AppError(404, "NOT_FOUND", "Selected room category was not found.");
  }

  const rows = await prisma.roomAvailability.findMany({
    where: {
      roomId,
      date: {
        gte: checkInDate,
        lt: checkOutDate,
      },
    },
    orderBy: { date: "asc" },
  });

  const dailyRows: RoomDailyAvailabilityRow[] = rows.map((row) => ({
    date: formatDateOnlyUTC(row.date),
    status: row.status,
    availableUnits: row.availableUnits,
    overridePriceInPaise: row.overridePriceInPaise,
    notes: row.notes,
  }));

  if (dailyRows.length === 0) {
    return {
      roomId,
      checkIn,
      checkOut,
      nights,
      status: "UNCONFIGURED",
      minAvailableUnits: room.totalUnits ?? null,
      unavailableDates: [],
      dailyRows: [],
    };
  }

  const unavailableDates: string[] = [];
  let hasLimited = false;
  let minUnits: number | null = null;

  for (const row of dailyRows) {
    if (row.availableUnits !== null) {
      minUnits = minUnits === null ? row.availableUnits : Math.min(minUnits, row.availableUnits);
    }

    const blockedByStatus =
      row.status === "UNAVAILABLE" || row.status === "MAINTENANCE";
    const blockedByUnits =
      row.availableUnits !== null && row.availableUnits < roomsRequested;

    if (blockedByStatus || blockedByUnits) {
      unavailableDates.push(row.date);
    } else if (row.status === "LIMITED") {
      hasLimited = true;
    }
  }

  let status: RoomRangeAvailabilityStatus = "AVAILABLE";
  if (unavailableDates.length > 0) {
    status = "UNAVAILABLE";
  } else if (hasLimited) {
    status = "LIMITED";
  }

  return {
    roomId,
    checkIn,
    checkOut,
    nights,
    status,
    minAvailableUnits: minUnits ?? room.totalUnits ?? null,
    unavailableDates,
    dailyRows,
  };
}

function generateEnquiryReference(prefix: "RLX-RM" | "RLX-TB"): string {
  const datePart = getTodayIST().replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
}

type BookingTxClient = Pick<
  typeof prisma,
  "bookingEnquiry" | "tableReservationEnquiry"
> & {
  $executeRaw?: typeof prisma.$executeRaw;
};

async function runWithDedupeTransaction<T>(
  fn: (tx: BookingTxClient) => Promise<T>
): Promise<T> {
  if (typeof prisma.$transaction === "function") {
    return prisma.$transaction((tx) => fn(tx));
  }
  return fn(prisma);
}

export function computeRoomEnquiryDedupeHash(params: {
  guestPhone: string;
  guestEmail?: string | null;
  roomId?: string | null;
  checkInIso: string;
  checkOutIso: string;
}): string {
  const normalizedPhone = normalizePhoneForDedupe(params.guestPhone);
  const normalizedEmail = normalizeEmail(params.guestEmail);
  const roomKey = params.roomId?.trim() || "any";
  const raw = `${normalizedPhone}|${normalizedEmail}|${roomKey}|${params.checkInIso}|${params.checkOutIso}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function computeTableReservationDedupeHash(params: {
  guestPhone: string;
  diningAreaId?: string | null;
  dateIso: string;
  preferredTimeSlot: string;
}): string {
  const normalizedPhone = normalizePhoneForDedupe(params.guestPhone);
  const areaKey = params.diningAreaId?.trim() || "any";
  const slotKey = sanitizeText(params.preferredTimeSlot).toLowerCase();
  const raw = `${normalizedPhone}|${areaKey}|${params.dateIso}|${slotKey}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export type CreateRoomEnquiryInput = {
  roomId?: string | null;
  guestName: string;
  guestEmail?: string | null;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  adultsCount: number;
  childrenCount?: number;
  roomsRequested?: number;
  specialRequests?: string | null;
};

export async function createRoomBookingEnquiry(
  input: CreateRoomEnquiryInput,
  clientIp: string
): Promise<{
  enquiry: BookingEnquiry;
  availabilityStatus: RoomRangeAvailabilityStatus;
}> {
  const { checkInDate, checkOutDate, checkIn, checkOut, nights } =
    validateStayDateRange(input.checkInDate, input.checkOutDate);

  const adultsCount = input.adultsCount;
  const childrenCount = input.childrenCount ?? 0;
  const roomsRequested = input.roomsRequested ?? 1;

  if (adultsCount < 1 || childrenCount < 0 || roomsRequested < 1) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Guest counts and rooms requested must be valid positive values."
    );
  }

  let availabilityStatus: RoomRangeAvailabilityStatus = "UNCONFIGURED";
  let estimatedTotalInPaise: number | null = null;
  let resolvedRoomId: string | null = null;

  if (input.roomId) {
    const room = await prisma.room.findUnique({
      where: { id: input.roomId },
    });

    if (!room) {
      throw new AppError(404, "NOT_FOUND", "Selected room category was not found.");
    }
    if (!room.isActive) {
      throw new AppError(
        409,
        "ROOM_INACTIVE",
        "This room category is currently not accepting enquiries."
      );
    }

    if (room.totalUnits !== null && roomsRequested > room.totalUnits) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Requested rooms (${roomsRequested}) exceed configured room units (${room.totalUnits}).`
      );
    }

    if (room.maxAdults !== null && adultsCount > room.maxAdults * roomsRequested) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Adults count (${adultsCount}) exceeds room limit (${room.maxAdults * roomsRequested}).`
      );
    }

    if (room.maxChildren !== null && childrenCount > room.maxChildren * roomsRequested) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Children count (${childrenCount}) exceeds room limit (${room.maxChildren * roomsRequested}).`
      );
    }

    if (
      room.maxOccupancy !== null &&
      adultsCount + childrenCount > room.maxOccupancy * roomsRequested
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Total guests (${adultsCount + childrenCount}) exceed room occupancy limit (${room.maxOccupancy * roomsRequested}).`
      );
    }

    const availability = await checkRoomAvailabilityRange(
      room.id,
      checkIn,
      checkOut,
      roomsRequested
    );

    if (availability.status === "UNAVAILABLE") {
      throw new AppError(
        409,
        "ROOM_UNAVAILABLE",
        "Selected dates are unavailable for this room category.",
        { unavailableDates: availability.unavailableDates }
      );
    }

    availabilityStatus = availability.status;
    resolvedRoomId = room.id;

    if (room.pricePerNightInPaise !== null) {
      const overrideMap = new Map(
        availability.dailyRows.map((r) => [r.date, r.overridePriceInPaise])
      );
      const stayDates = enumerateDateRange(checkIn, checkOut);
      let total = 0;
      for (const d of stayDates) {
        const nightly = overrideMap.get(d) ?? room.pricePerNightInPaise;
        total += nightly * roomsRequested;
      }
      estimatedTotalInPaise = total;
    } else if (nights > 0 && availability.dailyRows.length === nights) {
      const allOverridden = availability.dailyRows.every(
        (r) => r.overridePriceInPaise !== null
      );
      if (allOverridden) {
        estimatedTotalInPaise = availability.dailyRows.reduce(
          (sum, r) => sum + (r.overridePriceInPaise ?? 0) * roomsRequested,
          0
        );
      }
    }
  }

  const guestName = sanitizeText(input.guestName);
  const guestEmail = sanitizeNullableText(input.guestEmail)?.toLowerCase() ?? null;
  const guestPhone = sanitizeText(input.guestPhone);
  const specialRequests = sanitizeNullableText(input.specialRequests, {
    multiline: true,
  });

  const dedupeHash = computeRoomEnquiryDedupeHash({
    guestPhone,
    guestEmail,
    roomId: resolvedRoomId,
    checkInIso: checkIn,
    checkOutIso: checkOut,
  });

  const lockKey = `room_enquiry:${dedupeHash}`;
  let enquiry: BookingEnquiry;

  try {
    enquiry = await runWithDedupeTransaction(async (tx) => {
      if (typeof tx.$executeRaw === "function") {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      }

      const existingActive = await tx.bookingEnquiry.findFirst({
        where: {
          dedupeHash,
          status: { in: ["PENDING", "CONTACTED"] },
        },
        select: {
          id: true,
          enquiryReference: true,
        },
      });

      if (existingActive) {
        throw new AppError(
          409,
          "DUPLICATE_ENQUIRY",
          `An active room enquiry (${existingActive.enquiryReference}) already exists for these dates and contact details.`
        );
      }

      return tx.bookingEnquiry.create({
        data: {
          enquiryReference: generateEnquiryReference("RLX-RM"),
          roomId: resolvedRoomId,
          userId: null,
          guestName,
          guestEmail,
          guestPhone,
          checkInDate,
          checkOutDate,
          adultsCount,
          childrenCount,
          roomsRequested,
          specialRequests,
          estimatedTotalInPaise,
          currency: "INR",
          paymentIntentRef: null,
          status: "PENDING",
          internalNotes: null,
          handledById: null,
          dedupeHash,
          ipAddress: clientIp || null,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "DUPLICATE_ENQUIRY",
        "An active room enquiry already exists for these dates and contact details."
      );
    }
    throw error;
  }

  return { enquiry, availabilityStatus };
}

export type CreateTableReservationInput = {
  diningAreaId?: string | null;
  guestName: string;
  guestEmail?: string | null;
  guestPhone: string;
  reservationDate: string;
  preferredTimeSlot: string;
  partySize: number;
  occasion?: string | null;
  specialRequests?: string | null;
};

export async function createTableReservationEnquiry(
  input: CreateTableReservationInput,
  clientIp: string
): Promise<TableReservationEnquiry> {
  const { reservationDate, dateStr } = validateReservationDateIST(
    input.reservationDate
  );

  const partySize = input.partySize;
  if (partySize < 1 || partySize > 100) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Party size must be between 1 and 100 guests."
    );
  }

  let resolvedAreaId: string | null = null;
  if (input.diningAreaId) {
    const area = await prisma.diningArea.findUnique({
      where: { id: input.diningAreaId },
    });

    if (!area) {
      throw new AppError(404, "NOT_FOUND", "Selected dining space was not found.");
    }

    if (!area.isActive) {
      throw new AppError(
        409,
        "DINING_AREA_INACTIVE",
        "This dining space is currently inactive."
      );
    }

    if (!area.isReservable) {
      throw new AppError(
        409,
        "DINING_AREA_NOT_RESERVABLE",
        "This space does not accept advance table reservations."
      );
    }

    if (area.minPartySize !== null && partySize < area.minPartySize) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Minimum party size for ${area.name} is ${area.minPartySize} guests.`
      );
    }

    if (area.maxPartySize !== null && partySize > area.maxPartySize) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Maximum party size for ${area.name} is ${area.maxPartySize} guests.`
      );
    } else if (
      area.maxPartySize === null &&
      area.capacity !== null &&
      partySize > area.capacity
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        `Party size (${partySize}) exceeds capacity (${area.capacity}) for ${area.name}.`
      );
    }

    resolvedAreaId = area.id;
  }

  const guestName = sanitizeText(input.guestName);
  const guestEmail = sanitizeNullableText(input.guestEmail)?.toLowerCase() ?? null;
  const guestPhone = sanitizeText(input.guestPhone);
  const preferredTimeSlot = sanitizeText(input.preferredTimeSlot);
  const occasion = sanitizeNullableText(input.occasion);
  const specialRequests = sanitizeNullableText(input.specialRequests, {
    multiline: true,
  });

  const dedupeHash = computeTableReservationDedupeHash({
    guestPhone,
    diningAreaId: resolvedAreaId,
    dateIso: dateStr,
    preferredTimeSlot,
  });

  const lockKey = `table_reservation:${dedupeHash}`;

  try {
    return await runWithDedupeTransaction(async (tx) => {
      if (typeof tx.$executeRaw === "function") {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      }

      const existingActive = await tx.tableReservationEnquiry.findFirst({
        where: {
          dedupeHash,
          status: { in: ["PENDING", "CONTACTED"] },
        },
        select: {
          id: true,
          enquiryReference: true,
        },
      });

      if (existingActive) {
        throw new AppError(
          409,
          "DUPLICATE_ENQUIRY",
          `An active table reservation enquiry (${existingActive.enquiryReference}) already exists for this date, time slot, and phone number.`
        );
      }

      return tx.tableReservationEnquiry.create({
        data: {
          enquiryReference: generateEnquiryReference("RLX-TB"),
          diningAreaId: resolvedAreaId,
          userId: null,
          guestName,
          guestEmail,
          guestPhone,
          reservationDate,
          preferredTimeSlot,
          partySize,
          occasion,
          specialRequests,
          status: "PENDING",
          internalNotes: null,
          handledById: null,
          dedupeHash,
          ipAddress: clientIp || null,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "DUPLICATE_ENQUIRY",
        "An active table reservation enquiry already exists for this date, time slot, and phone number."
      );
    }
    throw error;
  }
}
