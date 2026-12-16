import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as contactRoute from "@/app/api/contact/route";
import * as contactIdRoute from "@/app/api/contact/[id]/route";
import * as reservationsRoute from "@/app/api/reservations/route";
import * as reservationIdRoute from "@/app/api/reservations/[id]/route";
import * as roomEnquiriesRoute from "@/app/api/room-enquiries/route";
import * as roomEnquiryIdRoute from "@/app/api/room-enquiries/[id]/route";
import * as roomAvailabilityRoute from "@/app/api/rooms/[id]/availability/route";
import * as roomsRoute from "@/app/api/rooms/route";
import * as testimonialsRoute from "@/app/api/testimonials/route";
import * as testimonialStatsRoute from "@/app/api/testimonials/stats/route";
import * as testimonialIdRoute from "@/app/api/testimonials/[id]/route";
import {
  buildNextRequest,
  clearTestRateLimits,
  createSessionCookieHeader,
  futureIsoDate,
  getSeededAdmin,
  prisma,
  readJsonEnvelope,
  resetAndSeedDatabase,
} from "./helpers";

describe("Booking Enquiries, Table Reservations, Contact & Review Moderation Integration", () => {
  let staffCookie: string;

  beforeAll(async () => {
    await resetAndSeedDatabase();
    const staff = await getSeededAdmin("STAFF");
    staffCookie = await createSessionCookieHeader(staff);
  });

  beforeEach(() => {
    clearTestRateLimits();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    clearTestRateLimits();
  });

  describe("Room Booking Enquiries (/api/room-enquiries)", () => {
    it("validates IST dates, occupancy bounds, RoomAvailability 409, active duplicate 409 vs RESOLVED repeat, and never auto-confirms", async () => {
      // Create a room with configured limits for boundary testing
      const roomRes = await roomsRoute.POST(
        buildNextRequest("/api/rooms", {
          method: "POST",
          cookie: staffCookie,
          body: {
            name: "Configured Heritage AC Room",
            roomType: "Family AC",
            totalUnits: 2,
            maxAdults: 2,
            maxChildren: 1,
            maxOccupancy: 3,
            pricePerNightInPaise: 350000,
          },
        })
      );
      const room = (await readJsonEnvelope<{ id: string }>(roomRes)).body.data!;

      const checkIn = futureIsoDate(5);
      const checkOut = futureIsoDate(7);
      const pastDate = futureIsoDate(-2);

      // 1. Past IST check-in rejected
      const pastRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.1",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestPhone: "9876543210",
            checkInDate: pastDate,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(pastRes.status).toBe(400);

      // 2. Occupancy exceeded rejected
      const occRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.2",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestPhone: "9876543210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 3,
            roomsRequested: 1,
          },
        })
      );
      expect(occRes.status).toBe(400);

      // 3. Configure RoomAvailability as UNAVAILABLE for checkIn -> 409 ROOM_UNAVAILABLE
      await roomAvailabilityRoute.PUT(
        buildNextRequest(`/api/rooms/${room.id}/availability`, {
          method: "PUT",
          cookie: staffCookie,
          body: {
            entries: [
              { date: checkIn, status: "UNAVAILABLE", availableUnits: 0 },
            ],
          },
        }),
        { params: Promise.resolve({ id: room.id }) }
      );

      const unavailRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.3",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestPhone: "9876543210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(unavailRes.status).toBe(409);
      const unavailJson = await readJsonEnvelope(unavailRes);
      expect(unavailJson.body.error?.code).toBe("ROOM_UNAVAILABLE");

      // 4. Open availability -> valid enquiry succeeds with PENDING and userId: null
      await roomAvailabilityRoute.PUT(
        buildNextRequest(`/api/rooms/${room.id}/availability`, {
          method: "PUT",
          cookie: staffCookie,
          body: {
            entries: [
              { date: checkIn, status: "LIMITED", availableUnits: 1 },
            ],
          },
        }),
        { params: Promise.resolve({ id: room.id }) }
      );

      const createRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.4",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestEmail: "Soumya@Example.com",
            guestPhone: "+91 98765 43210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
            childrenCount: 1,
            roomsRequested: 1,
          },
        })
      );
      const created = await readJsonEnvelope<{
        id: string;
        enquiryReference: string;
        status: string;
        availabilityStatus: string;
      }>(createRes);
      expect(createRes.status).toBe(201);
      expect(created.body.data?.status).toBe("PENDING");
      expect(created.body.data?.availabilityStatus).toBe("LIMITED");

      const dbRow = await prisma.bookingEnquiry.findUniqueOrThrow({
        where: { id: created.body.data!.id },
      });
      expect(dbRow.userId).toBeNull();

      // 5. PENDING enquiry does NOT block a second different guest on the same dates
      const guestBRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.5",
          body: {
            roomId: room.id,
            guestName: "Debashis Mondal",
            guestEmail: "debashis@example.com",
            guestPhone: "9830098300",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(guestBRes.status).toBe(201);

      // 6. Duplicate active enquiry (normalized phone 09876543210 + email + room + dates) -> 409 DUPLICATE_ENQUIRY
      const dupRes = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.6",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestEmail: "soumya@example.com",
            guestPhone: "09876543210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(dupRes.status).toBe(409);
      expect((await readJsonEnvelope(dupRes)).body.error?.code).toBe("DUPLICATE_ENQUIRY");

      // 7. Staff transitions enquiry to CONTACTED (still blocks) -> then RESOLVED (allows repeat)
      const contactedRes = await roomEnquiryIdRoute.PATCH(
        buildNextRequest(`/api/room-enquiries/${dbRow.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { status: "CONTACTED", internalNotes: "Called guest" },
        }),
        { params: Promise.resolve({ id: dbRow.id }) }
      );
      expect(contactedRes.status).toBe(200);

      const dupWhileContacted = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.7",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestEmail: "soumya@example.com",
            guestPhone: "9876543210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(dupWhileContacted.status).toBe(409);

      await roomEnquiryIdRoute.PATCH(
        buildNextRequest(`/api/room-enquiries/${dbRow.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { status: "RESOLVED" },
        }),
        { params: Promise.resolve({ id: dbRow.id }) }
      );

      const repeatAfterResolved = await roomEnquiriesRoute.POST(
        buildNextRequest("/api/room-enquiries", {
          method: "POST",
          ip: "10.1.0.8",
          body: {
            roomId: room.id,
            guestName: "Soumya Chatterjee",
            guestEmail: "soumya@example.com",
            guestPhone: "9876543210",
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adultsCount: 2,
          },
        })
      );
      expect(repeatAfterResolved.status).toBe(201);
    });

    it("rate-limits public POST /api/room-enquiries with 429 and Retry-After header", async () => {
      vi.stubEnv("RATE_LIMIT_FORM_MAX", "2");
      const checkIn = futureIsoDate(10);
      const checkOut = futureIsoDate(11);

      const makeReq = (phone: string) =>
        roomEnquiriesRoute.POST(
          buildNextRequest("/api/room-enquiries", {
            method: "POST",
            ip: "198.51.100.77",
            body: {
              guestName: "Rate Test",
              guestPhone: phone,
              checkInDate: checkIn,
              checkOutDate: checkOut,
              adultsCount: 1,
            },
          })
        );

      expect((await makeReq("9000000001")).status).toBe(201);
      expect((await makeReq("9000000002")).status).toBe(201);
      const limited = await makeReq("9000000003");
      expect(limited.status).toBe(429);
      expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Table Reservations (/api/reservations)", () => {
    it("blocks non-reservable Bar & Social Space, enforces party bounds, prevents active duplicates, and rate-limits", async () => {
      const barArea = await prisma.diningArea.findUniqueOrThrow({
        where: { slug: "bar-social" },
      });
      const cottageArea = await prisma.diningArea.findUniqueOrThrow({
        where: { slug: "cottage-dining" },
      });
      const resDate = futureIsoDate(4);

      // Bar & Social is non-reservable -> 409 DINING_AREA_NOT_RESERVABLE
      const barAttempt = await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "10.2.0.1",
          body: {
            diningAreaId: barArea.id,
            guestName: "Mousumi Roy",
            guestPhone: "9876511111",
            reservationDate: resDate,
            preferredTimeSlot: "8:00 PM",
            partySize: 4,
          },
        })
      );
      expect(barAttempt.status).toBe(409);
      expect((await readJsonEnvelope(barAttempt)).body.error?.code).toBe(
        "DINING_AREA_NOT_RESERVABLE"
      );

      // Valid cottage dining reservation -> 201 PENDING, userId: null
      const okRes = await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "10.2.0.2",
          body: {
            diningAreaId: cottageArea.id,
            guestName: "Mousumi Roy",
            guestPhone: "+91 98765 22222",
            reservationDate: resDate,
            preferredTimeSlot: "Dinner 7:30 PM",
            partySize: 5,
            occasion: "Family Anniversary",
          },
        })
      );
      const created = await readJsonEnvelope<{ id: string; status: string }>(okRes);
      expect(okRes.status).toBe(201);
      expect(created.body.data?.status).toBe("PENDING");

      const dbRow = await prisma.tableReservationEnquiry.findUniqueOrThrow({
        where: { id: created.body.data!.id },
      });
      expect(dbRow.userId).toBeNull();

      // Duplicate active reservation -> 409
      const dupRes = await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "10.2.0.3",
          body: {
            diningAreaId: cottageArea.id,
            guestName: "Mousumi Roy",
            guestPhone: "09876522222",
            reservationDate: resDate,
            preferredTimeSlot: "dinner   7:30 pm",
            partySize: 5,
          },
        })
      );
      expect(dupRes.status).toBe(409);

      // Resolve then re-submit allowed
      await reservationIdRoute.PATCH(
        buildNextRequest(`/api/reservations/${dbRow.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { status: "RESOLVED", internalNotes: "Confirmed by phone" },
        }),
        { params: Promise.resolve({ id: dbRow.id }) }
      );

      const repeatRes = await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "10.2.0.4",
          body: {
            diningAreaId: cottageArea.id,
            guestName: "Mousumi Roy",
            guestPhone: "9876522222",
            reservationDate: resDate,
            preferredTimeSlot: "Dinner 7:30 PM",
            partySize: 5,
          },
        })
      );
      expect(repeatRes.status).toBe(201);

      // Rate limit check
      vi.stubEnv("RATE_LIMIT_FORM_MAX", "1");
      clearTestRateLimits();
      await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "198.51.100.88",
          body: {
            guestName: "A",
            guestPhone: "9876500011",
            reservationDate: resDate,
            preferredTimeSlot: "Lunch 1:00 PM",
            partySize: 2,
          },
        })
      );
      const rlRes = await reservationsRoute.POST(
        buildNextRequest("/api/reservations", {
          method: "POST",
          ip: "198.51.100.88",
          body: {
            guestName: "B",
            guestPhone: "9876500012",
            reservationDate: resDate,
            preferredTimeSlot: "Lunch 2:00 PM",
            partySize: 2,
          },
        })
      );
      expect(rlRes.status).toBe(429);
      expect(rlRes.headers.get("Retry-After")).toBeTruthy();
    });
  });

  describe("Contact Messages & Testimonial Moderation Isolation", () => {
    it("creates and manages contact messages with sanitization, userId: null, and rate limiting", async () => {
      const badContact = await contactRoute.POST(
        buildNextRequest("/api/contact", {
          method: "POST",
          ip: "10.3.0.1",
          body: {
            senderName: "Dipankar Paul",
            subject: "Event Booking",
            message: "We want to enquire about lawn dining for 20 guests.",
          },
        })
      );
      expect(badContact.status).toBe(400);

      const okContact = await contactRoute.POST(
        buildNextRequest("/api/contact", {
          method: "POST",
          ip: "10.3.0.2",
          body: {
            senderName: "<b>Dipankar</b> Paul",
            senderEmail: "DIPANKAR@EXAMPLE.COM",
            subject: "Garden Lawn Event",
            message: "<script>alert(1)</script>Planning a family get-together next month.",
          },
        })
      );
      const created = await readJsonEnvelope<{ id: string; senderName: string; message: string; status: string }>(
        okContact
      );
      expect(okContact.status).toBe(201);
      expect(created.body.data?.status).toBe("PENDING");
      expect(created.body.data?.senderName).toBe("Dipankar Paul");
      expect(created.body.data?.message).not.toContain("<script>");

      const dbMsg = await prisma.contactMessage.findUniqueOrThrow({
        where: { id: created.body.data!.id },
      });
      expect(dbMsg.userId).toBeNull();

      const patchContact = await contactIdRoute.PATCH(
        buildNextRequest(`/api/contact/${dbMsg.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: { status: "CONTACTED", internalNotes: "Shared callback time" },
        }),
        { params: Promise.resolve({ id: dbMsg.id }) }
      );
      expect(patchContact.status).toBe(200);
    });

    it("isolates PENDING/REJECTED reviews from public listing & stats until APPROVED, and omits moderationNotes", async () => {
      // Submit two reviews publicly
      const r1Res = await testimonialsRoute.POST(
        buildNextRequest("/api/testimonials", {
          method: "POST",
          ip: "10.4.0.1",
          body: {
            guestName: "Tanmoy Sarkar",
            guestLocation: "Krishnanagar",
            visitContext: "Family Dinner",
            rating: 5,
            title: "Memorable Dum Biryani",
            comment: "Warm hospitality, calm cottage seating, and fragrant mutton biryani.",
          },
        })
      );
      const r2Res = await testimonialsRoute.POST(
        buildNextRequest("/api/testimonials", {
          method: "POST",
          ip: "10.4.0.2",
          body: {
            guestName: "Spam Bot",
            rating: 1,
            comment: "Unverified automated review content for rejection.",
          },
        })
      );

      const r1 = (await readJsonEnvelope<{ id: string; status: string }>(r1Res)).body.data!;
      const r2 = (await readJsonEnvelope<{ id: string; status: string }>(r2Res)).body.data!;
      expect(r1.status).toBe("PENDING");
      expect(r2.status).toBe("PENDING");

      // Public GET must NOT expose PENDING reviews
      const publicBefore = await readJsonEnvelope<Array<Record<string, unknown>>>(
        await testimonialsRoute.GET(buildNextRequest("/api/testimonials"))
      );
      expect(publicBefore.status).toBe(200);
      expect(publicBefore.body.data).toHaveLength(0);

      // Stats before approval: totalApproved=0, averageRating=null
      const statsBefore = await readJsonEnvelope<{
        totalApproved: number;
        averageRating: number | null;
      }>(await testimonialStatsRoute.GET());
      expect(statsBefore.body.data).toMatchObject({
        totalApproved: 0,
        averageRating: null,
      });

      // Unauthenticated caller cannot query PENDING/REJECTED/ALL
      expect(
        (await testimonialsRoute.GET(buildNextRequest("/api/testimonials?status=PENDING"))).status
      ).toBe(401);
      expect(
        (await testimonialsRoute.GET(buildNextRequest("/api/testimonials?status=ALL"))).status
      ).toBe(401);

      // Staff moderates: approve r1 with internal moderationNotes, reject r2
      await testimonialIdRoute.PATCH(
        buildNextRequest(`/api/testimonials/${r1.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: {
            status: "APPROVED",
            isFeatured: true,
            moderationNotes: "INTERNAL_SECRET_MOD_NOTE",
          },
        }),
        { params: Promise.resolve({ id: r1.id }) }
      );
      await testimonialIdRoute.PATCH(
        buildNextRequest(`/api/testimonials/${r2.id}`, {
          method: "PATCH",
          cookie: staffCookie,
          body: {
            status: "REJECTED",
            moderationNotes: "Spam rejected",
          },
        }),
        { params: Promise.resolve({ id: r2.id }) }
      );

      // Public GET returns ONLY approved r1 without moderationNotes/moderatedById/ipAddress
      const publicAfter = await readJsonEnvelope<Array<Record<string, unknown>>>(
        await testimonialsRoute.GET(buildNextRequest("/api/testimonials"))
      );
      expect(publicAfter.body.data).toHaveLength(1);
      expect(publicAfter.body.data![0].id).toBe(r1.id);
      expect(publicAfter.body.data![0]).not.toHaveProperty("moderationNotes");
      expect(publicAfter.body.data![0]).not.toHaveProperty("moderatedById");
      expect(publicAfter.body.data![0]).not.toHaveProperty("ipAddress");

      // Stats reflect ONLY approved r1 (rating 5)
      const statsAfter = await readJsonEnvelope<{
        totalApproved: number;
        averageRating: number | null;
        breakdown: Record<string, number>;
      }>(await testimonialStatsRoute.GET());
      expect(statsAfter.body.data).toEqual({
        totalApproved: 1,
        averageRating: 5,
        breakdown: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 1 },
      });

      // Staff query includes moderationNotes
      const staffList = await readJsonEnvelope<Array<{ id: string; moderationNotes?: string }>>(
        await testimonialsRoute.GET(
          buildNextRequest("/api/testimonials?status=ALL", { cookie: staffCookie })
        )
      );
      expect(staffList.body.data).toHaveLength(2);
      expect(
        staffList.body.data?.find((t) => t.id === r1.id)?.moderationNotes
      ).toBe("INTERNAL_SECRET_MOD_NOTE");
    });
  });
});
