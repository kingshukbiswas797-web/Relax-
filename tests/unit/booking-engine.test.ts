import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    room: {
      findUnique: vi.fn(),
    },
    roomAvailability: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    diningArea: {
      findUnique: vi.fn(),
    },
    bookingEnquiry: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    tableReservationEnquiry: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

import {
  checkRoomDateAvailability,
  createRoomBookingEnquiry,
  createTableReservationEnquiry,
  formatUtcDateOnly,
  generateReferenceCode,
  getTodayIstDateString,
  parseStrictDateOnly,
} from "@/lib/booking-engine";

describe("booking-engine — strict date parsing & Asia/Kolkata IST helpers", () => {
  it("parses strict YYYY-MM-DD strings to exact UTC midnight", () => {
    const parsed = parseStrictDateOnly("2026-12-25");
    expect(parsed.toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(formatUtcDateOnly(parsed)).toBe("2026-12-25");

    // Leap day in leap year 2028
    expect(parseStrictDateOnly("2028-02-29").toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("rejects malformed and non-existent calendar dates", () => {
    expect(() => parseStrictDateOnly("2026/12/25")).toThrow();
    expect(() => parseStrictDateOnly("2026-2-5")).toThrow();
    expect(() => parseStrictDateOnly("2026-02-29")).toThrow(); // 2026 is not a leap year
    expect(() => parseStrictDateOnly("2026-04-31")).toThrow();
    expect(() => parseStrictDateOnly("2026-13-01")).toThrow();
    expect(() => parseStrictDateOnly("not-a-date")).toThrow();
  });

  it("computes Asia/Kolkata (+05:30) date accurately across UTC midnight boundary", () => {
    // 18:29:59 UTC == 23:59:59 IST on the same day
    expect(getTodayIstDateString(new Date("2026-06-15T18:29:59.000Z"))).toBe("2026-06-15");
    // 18:30:00 UTC == 00:00:00 IST on the next day
    expect(getTodayIstDateString(new Date("2026-06-15T18:30:00.000Z"))).toBe("2026-06-16");
  });

  it("generates reference codes with prefix and IST date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-10T18:30:00.000Z")); // 2026-08-11 IST
    expect(generateReferenceCode("RM")).toMatch(/^RLX-RM-20260811-[A-F0-9]{6}$/);
    expect(generateReferenceCode("TB")).toMatch(/^RLX-TB-20260811-[A-F0-9]{6}$/);
    expect(generateReferenceCode("CT")).toMatch(/^RLX-CT-20260811-[A-F0-9]{6}$/);
    vi.useRealTimers();
  });
});

describe("booking-engine — room availability & booking/table validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // 2026-07-01 04:30 UTC == 2026-07-01 10:00 IST
    vi.setSystemTime(new Date("2026-07-01T04:30:00.000Z"));

    mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => unknown) =>
      fn(mockPrisma)
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects past check-in, checkOut <= checkIn, and stays over 30 nights", async () => {
    await expect(
      checkRoomDateAvailability({
        roomId: "room-1",
        checkInDateStr: "2026-06-30",
        checkOutDateStr: "2026-07-02",
      })
    ).rejects.toMatchObject({ code: "INVALID_DATE_RANGE", status: 400 });

    await expect(
      checkRoomDateAvailability({
        roomId: "room-1",
        checkInDateStr: "2026-07-05",
        checkOutDateStr: "2026-07-05",
      })
    ).rejects.toMatchObject({ code: "INVALID_DATE_RANGE", status: 400 });

    await expect(
      checkRoomDateAvailability({
        roomId: "room-1",
        checkInDateStr: "2026-07-01",
        checkOutDateStr: "2026-08-01", // 31 nights
      })
    ).rejects.toMatchObject({ code: "INVALID_DATE_RANGE", status: 400 });
  });

  it("detects missing room, inactive room, and blocked/zero-unit dates", async () => {
    mockPrisma.room.findUnique.mockResolvedValueOnce(null);
    await expect(
      checkRoomDateAvailability({
        roomId: "missing",
        checkInDateStr: "2026-07-05",
        checkOutDateStr: "2026-07-07",
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });

    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: "room-1",
      name: "Family AC Room",
      isAvailable: false,
      maxOccupancy: 4,
    });
    const inactiveResult = await checkRoomDateAvailability({
      roomId: "room-1",
      checkInDateStr: "2026-07-05",
      checkOutDateStr: "2026-07-07",
    });
    expect(inactiveResult.available).toBe(false);

    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: "room-1",
      name: "Family AC Room",
      isAvailable: true,
      maxOccupancy: 4,
    });
    mockPrisma.roomAvailability.findMany.mockResolvedValueOnce([
      { date: new Date("2026-07-05T00:00:00.000Z"), status: "AVAILABLE", unitsAvailable: 2 },
      { date: new Date("2026-07-06T00:00:00.000Z"), status: "BOOKED", unitsAvailable: 0 },
    ]);
    const blockedResult = await checkRoomDateAvailability({
      roomId: "room-1",
      checkInDateStr: "2026-07-05",
      checkOutDateStr: "2026-07-07",
    });
    expect(blockedResult.available).toBe(false);
    expect(blockedResult.blockedDates).toEqual(["2026-07-06"]);
  });

  it("enforces occupancy, duplicate protection, and PENDING status on room enquiry", async () => {
    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: "room-1",
      isAvailable: true,
      maxOccupancy: 3,
    });
    await expect(
      createRoomBookingEnquiry({
        roomId: "room-1",
        guestName: "Arijit Sen",
        contactNumber: "+91 98765 43210",
        checkInDate: "2026-07-10",
        checkOutDate: "2026-07-12",
        guestsCount: 4,
      })
    ).rejects.toMatchObject({ code: "MAX_OCCUPANCY_EXCEEDED", status: 400 });

    // Duplicate enquiry returns 409 with existing reference code
    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: "room-1",
      isAvailable: true,
      maxOccupancy: 4,
    });
    mockPrisma.roomAvailability.findMany.mockResolvedValueOnce([]);
    mockPrisma.bookingEnquiry.findFirst.mockResolvedValueOnce({
      id: "enq-prev",
      referenceCode: "RLX-RM-20260701-ABCDEF",
      status: "PENDING",
    });

    await expect(
      createRoomBookingEnquiry({
        roomId: "room-1",
        guestName: "Arijit Sen",
        contactNumber: "9876543210",
        checkInDate: "2026-07-10",
        checkOutDate: "2026-07-12",
        guestsCount: 2,
      })
    ).rejects.toMatchObject({ code: "DUPLICATE_ENQUIRY", status: 409 });

    // Successful enquiry persists strictly as PENDING
    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: "room-1",
      isAvailable: true,
      maxOccupancy: 4,
    });
    mockPrisma.roomAvailability.findMany.mockResolvedValueOnce([]);
    mockPrisma.bookingEnquiry.findFirst.mockResolvedValueOnce(null);
    mockPrisma.roomAvailability.findFirst.mockResolvedValueOnce(null);
    mockPrisma.bookingEnquiry.create.mockImplementationOnce(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: "enq-new",
        referenceCode: data.referenceCode,
        status: data.status,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        guestsCount: data.guestsCount,
        roomId: data.roomId,
        createdAt: new Date("2026-07-01T04:30:00.000Z"),
      })
    );

    const created = await createRoomBookingEnquiry({
      roomId: "room-1",
      guestName: "<script>Arijit</script> Sen",
      contactNumber: "+91 98765-43210",
      checkInDate: "2026-07-10",
      checkOutDate: "2026-07-12",
      guestsCount: 2,
    });
    expect(created.status).toBe("PENDING");
    expect(created.checkInDate).toBe("2026-07-10");
    expect(created.checkOutDate).toBe("2026-07-12");
    expect(created.referenceCode).toMatch(/^RLX-RM-20260701-/);
  });

  it("validates table reservation dates, dining area status, duplicates, and PENDING state", async () => {
    await expect(
      createTableReservationEnquiry({
        guestName: "Riya Das",
        contactNumber: "9876543210",
        preferredDate: "2026-06-30",
        preferredTime: "20:00",
        guestsCount: 4,
      })
    ).rejects.toMatchObject({ code: "INVALID_DATE", status: 400 });

    mockPrisma.diningArea.findUnique.mockResolvedValueOnce({ id: "area-1", isActive: false });
    await expect(
      createTableReservationEnquiry({
        diningAreaId: "area-1",
        guestName: "Riya Das",
        contactNumber: "9876543210",
        preferredDate: "2026-07-02",
        preferredTime: "20:00",
        guestsCount: 4,
      })
    ).rejects.toMatchObject({ code: "DINING_AREA_INACTIVE", status: 409 });

    mockPrisma.diningArea.findUnique.mockResolvedValueOnce({ id: "area-1", isActive: true });
    mockPrisma.tableReservationEnquiry.findFirst.mockResolvedValueOnce(null);
    mockPrisma.tableReservationEnquiry.create.mockImplementationOnce(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: "res-1",
        referenceCode: data.referenceCode,
        status: data.status,
        diningAreaId: data.diningAreaId,
        preferredDate: data.preferredDate,
        preferredTime: data.preferredTime,
        guestsCount: data.guestsCount,
        createdAt: new Date("2026-07-01T04:30:00.000Z"),
      })
    );

    const created = await createTableReservationEnquiry({
      diningAreaId: "area-1",
      guestName: "Riya Das",
      contactNumber: "9876543210",
      preferredDate: "2026-07-02",
      preferredTime: "20:00",
      guestsCount: 4,
    });
    expect(created.status).toBe("PENDING");
    expect(created.preferredDate).toBe("2026-07-02");
    expect(created.referenceCode).toMatch(/^RLX-TB-20260701-/);
  });
});
