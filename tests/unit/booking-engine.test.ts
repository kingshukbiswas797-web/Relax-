import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockRoomFindUnique = vi.fn();
const mockRoomAvailabilityFindMany = vi.fn();
const mockBookingEnquiryFindFirst = vi.fn();
const mockBookingEnquiryCreate = vi.fn();
const mockDiningAreaFindUnique = vi.fn();
const mockTableReservationFindFirst = vi.fn();
const mockTableReservationCreate = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    room: {
      findUnique: (...args: unknown[]) => mockRoomFindUnique(...args),
    },
    roomAvailability: {
      findMany: (...args: unknown[]) => mockRoomAvailabilityFindMany(...args),
    },
    bookingEnquiry: {
      findFirst: (...args: unknown[]) => mockBookingEnquiryFindFirst(...args),
      create: (...args: unknown[]) => mockBookingEnquiryCreate(...args),
    },
    diningArea: {
      findUnique: (...args: unknown[]) => mockDiningAreaFindUnique(...args),
    },
    tableReservationEnquiry: {
      findFirst: (...args: unknown[]) => mockTableReservationFindFirst(...args),
      create: (...args: unknown[]) => mockTableReservationCreate(...args),
    },
  },
}));

import {
  calculateNights,
  checkRoomAvailabilityRange,
  computeRoomEnquiryDedupeHash,
  computeTableReservationDedupeHash,
  createRoomBookingEnquiry,
  createTableReservationEnquiry,
  enumerateDateRange,
  getTodayIST,
  isValidIsoDate,
  validateReservationDateIST,
  validateStayDateRange,
} from "@/lib/booking-engine";

describe("IST date & range validation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 2026-06-10 20:00 UTC = 2026-06-11 01:30 IST
    vi.setSystemTime(new Date("2026-06-10T20:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes today in Asia/Kolkata (IST)", () => {
    expect(getTodayIST()).toBe("2026-06-11");
  });

  it("validates calendar dates and enumerates stay ranges", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false); // 2026 is not a leap year
    expect(isValidIsoDate("2028-02-29")).toBe(true);
    expect(isValidIsoDate("2026-06-31")).toBe(false);

    expect(calculateNights("2026-06-11", "2026-06-14")).toBe(3);
    expect(enumerateDateRange("2026-06-11", "2026-06-14")).toEqual([
      "2026-06-11",
      "2026-06-12",
      "2026-06-13",
    ]);
  });

  it("rejects past IST dates, non-positive stays, and stays exceeding 30 nights", () => {
    expect(() => validateStayDateRange("2026-06-10", "2026-06-12")).toThrowError(
      /past \(IST\)/i
    );
    expect(() => validateStayDateRange("2026-06-11", "2026-06-11")).toThrowError(
      /after check-in/i
    );
    expect(() => validateStayDateRange("2026-06-11", "2026-07-12")).toThrowError(
      /30 nights/i
    );

    expect(validateStayDateRange("2026-06-11", "2026-06-13")).toMatchObject({
      checkIn: "2026-06-11",
      checkOut: "2026-06-13",
      nights: 2,
    });

    expect(() => validateReservationDateIST("2026-06-10")).toThrowError(/past \(IST\)/i);
    expect(validateReservationDateIST("2026-06-11").dateStr).toBe("2026-06-11");
  });

  it("computes deterministic dedupe hashes across phone/email/slot formats", () => {
    const h1 = computeRoomEnquiryDedupeHash({
      guestPhone: "+91 98765 43210",
      guestEmail: "Guest@Example.com",
      roomId: "room_1",
      checkInIso: "2026-06-12",
      checkOutIso: "2026-06-14",
    });
    const h2 = computeRoomEnquiryDedupeHash({
      guestPhone: "09876543210",
      guestEmail: "  guest@example.com ",
      roomId: "room_1",
      checkInIso: "2026-06-12",
      checkOutIso: "2026-06-14",
    });
    expect(h1).toBe(h2);

    const t1 = computeTableReservationDedupeHash({
      guestPhone: "+91 98300-11223",
      diningAreaId: "area_1",
      dateIso: "2026-06-12",
      preferredTimeSlot: "  Dinner   7:30 PM ",
    });
    const t2 = computeTableReservationDedupeHash({
      guestPhone: "9830011223",
      diningAreaId: "area_1",
      dateIso: "2026-06-12",
      preferredTimeSlot: "dinner 7:30 pm",
    });
    expect(t1).toBe(t2);
  });
});

describe("Room availability & enquiry booking engine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-11T06:00:00.000Z"));
    mockRoomFindUnique.mockReset();
    mockRoomAvailabilityFindMany.mockReset();
    mockBookingEnquiryFindFirst.mockReset();
    mockBookingEnquiryCreate.mockReset();
    mockDiningAreaFindUnique.mockReset();
    mockTableReservationFindFirst.mockReset();
    mockTableReservationCreate.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("evaluates UNCONFIGURED, AVAILABLE, LIMITED, and UNAVAILABLE room availability ranges", async () => {
    mockRoomFindUnique.mockResolvedValue({ id: "room_1", totalUnits: null, isActive: true });
    mockRoomAvailabilityFindMany.mockResolvedValueOnce([]);
    const unconfigured = await checkRoomAvailabilityRange("room_1", "2026-06-12", "2026-06-14", 1);
    expect(unconfigured.status).toBe("UNCONFIGURED");
    expect(unconfigured.minAvailableUnits).toBeNull();

    mockRoomAvailabilityFindMany.mockResolvedValueOnce([
      {
        date: new Date("2026-06-12T00:00:00.000Z"),
        status: "LIMITED",
        availableUnits: 2,
        overridePriceInPaise: null,
        notes: "Weekend rush",
      },
      {
        date: new Date("2026-06-13T00:00:00.000Z"),
        status: "AVAILABLE",
        availableUnits: 4,
        overridePriceInPaise: null,
        notes: null,
      },
    ]);
    const limited = await checkRoomAvailabilityRange("room_1", "2026-06-12", "2026-06-14", 2);
    expect(limited.status).toBe("LIMITED");
    expect(limited.minAvailableUnits).toBe(2);

    mockRoomAvailabilityFindMany.mockResolvedValueOnce([
      {
        date: new Date("2026-06-12T00:00:00.000Z"),
        status: "MAINTENANCE",
        availableUnits: 0,
        overridePriceInPaise: null,
        notes: null,
      },
    ]);
    const unavailable = await checkRoomAvailabilityRange("room_1", "2026-06-12", "2026-06-13", 1);
    expect(unavailable.status).toBe("UNAVAILABLE");
    expect(unavailable.unavailableDates).toEqual(["2026-06-12"]);
  });

  it("creates a PENDING room enquiry with userId: null for R4 null-configured rooms", async () => {
    mockRoomFindUnique.mockResolvedValue({
      id: "room_1",
      isActive: true,
      totalUnits: null,
      maxAdults: null,
      maxChildren: null,
      maxOccupancy: null,
      pricePerNightInPaise: null,
    });
    mockRoomAvailabilityFindMany.mockResolvedValueOnce([]);
    mockBookingEnquiryFindFirst.mockResolvedValueOnce(null);
    mockBookingEnquiryCreate.mockImplementationOnce(async ({ data }) => ({
      id: "enq_1",
      ...data,
    }));

    const result = await createRoomBookingEnquiry(
      {
        roomId: "room_1",
        guestName: "  <b>Aritra</b> Sen ",
        guestEmail: "ARITRA@EXAMPLE.COM",
        guestPhone: "+91 98765 43210",
        checkInDate: "2026-06-15",
        checkOutDate: "2026-06-17",
        adultsCount: 2,
        childrenCount: 1,
        roomsRequested: 1,
      },
      "127.0.0.1"
    );

    expect(result.availabilityStatus).toBe("UNCONFIGURED");
    expect(result.enquiry.status).toBe("PENDING");
    expect(result.enquiry.userId).toBeNull();
    expect(result.enquiry.estimatedTotalInPaise).toBeNull();
    expect(result.enquiry.guestName).toBe("Aritra Sen");
    expect(result.enquiry.enquiryReference).toMatch(/^RLX-RM-\d{8}-[A-F0-9]{6}$/);
  });

  it("enforces configured room occupancy/units limits, inactive/unavailable rooms, and duplicate prevention", async () => {
    mockRoomFindUnique.mockResolvedValue({
      id: "room_2",
      isActive: false,
      totalUnits: 3,
      maxAdults: 2,
      maxChildren: 2,
      maxOccupancy: 3,
      pricePerNightInPaise: 300000,
    });

    await expect(
      createRoomBookingEnquiry(
        {
          roomId: "room_2",
          guestName: "Guest",
          guestPhone: "9876543210",
          checkInDate: "2026-06-15",
          checkOutDate: "2026-06-17",
          adultsCount: 2,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 409, code: "ROOM_INACTIVE" });

    mockRoomFindUnique.mockResolvedValue({
      id: "room_2",
      isActive: true,
      totalUnits: 2,
      maxAdults: 2,
      maxChildren: 1,
      maxOccupancy: 3,
      pricePerNightInPaise: 300000,
    });

    await expect(
      createRoomBookingEnquiry(
        {
          roomId: "room_2",
          guestName: "Guest",
          guestPhone: "9876543210",
          checkInDate: "2026-06-15",
          checkOutDate: "2026-06-17",
          adultsCount: 4,
          roomsRequested: 1,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    // Duplicate check triggers 409 DUPLICATE_ENQUIRY when PENDING/CONTACTED exists
    mockRoomAvailabilityFindMany.mockResolvedValueOnce([]);
    mockBookingEnquiryFindFirst.mockResolvedValueOnce({
      id: "existing_1",
      enquiryReference: "RLX-RM-20260611-AABBCC",
    });

    await expect(
      createRoomBookingEnquiry(
        {
          roomId: "room_2",
          guestName: "Guest",
          guestPhone: "9876543210",
          checkInDate: "2026-06-15",
          checkOutDate: "2026-06-17",
          adultsCount: 2,
          roomsRequested: 1,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 409, code: "DUPLICATE_ENQUIRY" });

    expect(mockBookingEnquiryFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { in: ["PENDING", "CONTACTED"] },
        }),
      })
    );
  });
});

describe("Table reservation booking engine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-11T06:00:00.000Z"));
    mockDiningAreaFindUnique.mockReset();
    mockTableReservationFindFirst.mockReset();
    mockTableReservationCreate.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects non-reservable or inactive dining areas and enforces party bounds", async () => {
    mockDiningAreaFindUnique.mockResolvedValueOnce({
      id: "bar_1",
      name: "Bar & Social Space",
      isActive: true,
      isReservable: false,
      minPartySize: null,
      maxPartySize: null,
      capacity: null,
    });

    await expect(
      createTableReservationEnquiry(
        {
          diningAreaId: "bar_1",
          guestName: "Rohan Das",
          guestPhone: "9876543210",
          reservationDate: "2026-06-15",
          preferredTimeSlot: "8:00 PM",
          partySize: 4,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 409, code: "DINING_AREA_NOT_RESERVABLE" });

    mockDiningAreaFindUnique.mockResolvedValueOnce({
      id: "cottage_1",
      name: "Cottage Dining",
      isActive: true,
      isReservable: true,
      minPartySize: 2,
      maxPartySize: 8,
      capacity: 10,
    });

    await expect(
      createTableReservationEnquiry(
        {
          diningAreaId: "cottage_1",
          guestName: "Rohan Das",
          guestPhone: "9876543210",
          reservationDate: "2026-06-15",
          preferredTimeSlot: "8:00 PM",
          partySize: 10,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });

  it("creates PENDING table reservation with userId: null and prevents active duplicates", async () => {
    mockDiningAreaFindUnique.mockResolvedValue({
      id: "ac_1",
      name: "AC Dining 1",
      isActive: true,
      isReservable: true,
      minPartySize: null,
      maxPartySize: null,
      capacity: null,
    });
    mockTableReservationFindFirst.mockResolvedValueOnce(null);
    mockTableReservationCreate.mockImplementationOnce(async ({ data }) => ({
      id: "tb_1",
      ...data,
    }));

    const created = await createTableReservationEnquiry(
      {
        diningAreaId: "ac_1",
        guestName: "Rohan Das",
        guestPhone: "+91 98765 43210",
        reservationDate: "2026-06-15",
        preferredTimeSlot: "Dinner 8:00 PM",
        partySize: 4,
      },
      "127.0.0.1"
    );

    expect(created.status).toBe("PENDING");
    expect(created.userId).toBeNull();
    expect(created.enquiryReference).toMatch(/^RLX-TB-\d{8}-[A-F0-9]{6}$/);

    mockTableReservationFindFirst.mockResolvedValueOnce({
      id: "tb_1",
      enquiryReference: created.enquiryReference,
    });

    await expect(
      createTableReservationEnquiry(
        {
          diningAreaId: "ac_1",
          guestName: "Rohan Das",
          guestPhone: "09876543210",
          reservationDate: "2026-06-15",
          preferredTimeSlot: "dinner 8:00 pm",
          partySize: 4,
        },
        "127.0.0.1"
      )
    ).rejects.toMatchObject({ status: 409, code: "DUPLICATE_ENQUIRY" });
  });
});
