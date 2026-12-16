import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as settingsRoute from "@/app/api/settings/route";
import {
  createRoomBookingEnquiry,
  createTableReservationEnquiry,
} from "@/lib/booking-engine";
import { sanitizeText, sanitizeUrl } from "@/lib/sanitize";
import {
  buildNextRequest,
  clearTestRateLimits,
  createSessionCookieHeader,
  futureIsoDate,
  getSeededAdmin,
  prisma,
  resetAndSeedDatabase,
} from "./helpers";

describe("Gate 2 Challenger Regression Probes", () => {
  let staffCookie: string;

  beforeAll(async () => {
    await resetAndSeedDatabase();
    const staff = await getSeededAdmin("STAFF");
    staffCookie = await createSessionCookieHeader(staff);
  });

  beforeEach(() => {
    clearTestRateLimits();
  });

  it("prevents duplicate active table reservations under concurrent identical submissions", async () => {
    const resDate = futureIsoDate(6);
    const area = await prisma.diningArea.findFirstOrThrow({
      where: { isActive: true, isReservable: true },
    });

    const input = {
      diningAreaId: area.id,
      guestName: "Concurrent Diner",
      guestPhone: "9876543299",
      reservationDate: resDate,
      preferredTimeSlot: "Dinner 7:30 PM",
      partySize: 4,
    };

    const results = await Promise.allSettled([
      createTableReservationEnquiry(input, "127.0.0.1"),
      createTableReservationEnquiry(input, "127.0.0.1"),
      createTableReservationEnquiry(input, "127.0.0.1"),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(2);
  });

  it("prevents duplicate active room enquiries under concurrent identical submissions", async () => {
    const checkIn = futureIsoDate(6);
    const checkOut = futureIsoDate(8);

    const input = {
      roomId: null,
      guestName: "Concurrent Guest",
      guestEmail: "concurrent@example.com",
      guestPhone: "9876543288",
      checkInDate: checkIn,
      checkOutDate: checkOut,
      adultsCount: 2,
    };

    const results = await Promise.allSettled([
      createRoomBookingEnquiry(input, "127.0.0.1"),
      createRoomBookingEnquiry(input, "127.0.0.1"),
      createRoomBookingEnquiry(input, "127.0.0.1"),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(2);
  });

  it("rejects backslash protocol-relative open-redirect URLs (/\\evil.com) in sanitizeUrl and PATCH /api/settings", async () => {
    expect(sanitizeUrl("/\\evil.com")).toBeNull();
    expect(sanitizeUrl("/\\evil.com/phish")).toBeNull();

    const res = await settingsRoute.PATCH(
      buildNextRequest("/api/settings", {
        method: "PATCH",
        cookie: staffCookie,
        body: {
          socialLinks: [
            {
              platform: "INSTAGRAM",
              label: "Instagram",
              url: "/\\evil.com",
              isActive: true,
              displayOrder: 1,
            },
          ],
        },
      })
    );

    expect(res.status).toBe(400);
  });

  it("strips nested dangerous URI schemes and unclosed HTML tags in sanitizeText", () => {
    const nested = sanitizeText("javajavascript:script:alert(1)");
    expect(nested.toLowerCase()).not.toContain("javascript:");

    const unclosed = sanitizeText("<img src=x onerror=alert(1)");
    expect(unclosed).not.toContain("<");
  });
});
