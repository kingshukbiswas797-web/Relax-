import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PATCH as contactPatch } from "@/app/api/contact/[id]/route";
import { POST as contactPost } from "@/app/api/contact/route";
import { PATCH as reservationPatch } from "@/app/api/reservations/[id]/route";
import { GET as reservationsGet, POST as reservationsPost } from "@/app/api/reservations/route";
import { PATCH as roomEnquiryPatch } from "@/app/api/room-enquiries/[id]/route";
import { GET as roomEnquiriesGet, POST as roomEnquiriesPost } from "@/app/api/room-enquiries/route";
import {
  GET as roomAvailabilityGet,
  PUT as roomAvailabilityPut,
} from "@/app/api/rooms/[id]/availability/route";
import { prisma } from "@/lib/db";
import { resetRateLimiter } from "@/lib/rate-limit";
import {
  SEED_ADMIN_EMAIL,
  SEED_ADMIN_PASSWORD,
  ensureSeededOnce,
  futureIstDate,
  loginAndGetCookie,
  makeNextRequest,
  pastIstDate,
} from "./helpers";

describe("Booking engine, room availability, reservations & enquiry workflow", () => {
  let adminCookie = "";
  let testRoomId = "";
  let inactiveRoomId = "";
  let testDiningAreaId = "";
  let inactiveDiningAreaId = "";

  const createdEnquiryIds: string[] = [];
  const createdReservationIds: string[] = [];
  const createdContactIds: string[] = [];

  beforeAll(async () => {
    ensureSeededOnce();
    resetRateLimiter();
    adminCookie = await loginAndGetCookie(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD);

    const suffix = Date.now();
    const room = await prisma.room.create({
      data: {
        name: "Integration Test AC Suite",
        slug: `integration-ac-suite-${suffix}`,
        description: "Test room for availability and booking integration verification.",
        bedConfiguration: "2 Double Beds",
        maxOccupancy: 3,
        isAvailable: true,
      },
    });
    testRoomId = room.id;

    const inactiveRoom = await prisma.room.create({
      data: {
        name: "Integration Inactive Room",
        slug: `integration-inactive-room-${suffix}`,
        description: "Unavailable room for 409 testing.",
        bedConfiguration: "1 Double Bed",
        isAvailable: false,
      },
    });
    inactiveRoomId = inactiveRoom.id;

    const area = await prisma.diningArea.create({
      data: {
        name: `Integration Cottage ${suffix}`,
        slug: `integration-cottage-${suffix}`,
        areaType: "COTTAGE_DINING",
        description: "Active dining area for table reservation tests.",
        isActive: true,
      },
    });
    testDiningAreaId = area.id;

    const inactiveArea = await prisma.diningArea.create({
      data: {
        name: `Integration Closed Hall ${suffix}`,
        slug: `integration-closed-hall-${suffix}`,
        areaType: "INDOOR_DINING",
        description: "Inactive dining area for 409 testing.",
        isActive: false,
      },
    });
    inactiveDiningAreaId = inactiveArea.id;
  });

  beforeEach(() => {
    resetRateLimiter();
  });

  afterAll(async () => {
    if (createdEnquiryIds.length) {
      await prisma.bookingEnquiry.deleteMany({ where: { id: { in: createdEnquiryIds } } });
    }
    if (createdReservationIds.length) {
      await prisma.tableReservationEnquiry.deleteMany({
        where: { id: { in: createdReservationIds } },
      });
    }
    if (createdContactIds.length) {
      await prisma.contactMessage.deleteMany({ where: { id: { in: createdContactIds } } });
    }
    await prisma.room.deleteMany({ where: { id: { in: [testRoomId, inactiveRoomId] } } });
    await prisma.diningArea.deleteMany({
      where: { id: { in: [testDiningAreaId, inactiveDiningAreaId] } },
    });
    await prisma.$disconnect();
  });

  it("checks room availability, blocks dates via PUT, and rejects unavailable room enquiries", async () => {
    const day1 = futureIstDate(12);
    const day2 = futureIstDate(13);
    const day3 = futureIstDate(14);
    const day4 = futureIstDate(15);

    // Initially open
    const openRes = await roomAvailabilityGet(
      makeNextRequest(`/api/rooms/${testRoomId}/availability?checkIn=${day1}&checkOut=${day4}`),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect(openRes.status).toBe(200);
    const openBody = await openRes.json();
    expect(openBody.data).toEqual({ available: true, blockedDates: [] });

    // Admin blocks day2 (BLOCKED) and day3 (unitsAvailable: 0)
    const putBlocked = await roomAvailabilityPut(
      makeNextRequest(`/api/rooms/${testRoomId}/availability`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
          dates: [day2],
          status: "BLOCKED",
          notes: "Maintenance",
        },
      }),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect(putBlocked.status).toBe(200);

    const putZeroUnits = await roomAvailabilityPut(
      makeNextRequest(`/api/rooms/${testRoomId}/availability`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
          dates: [day3],
          status: "ENQUIRY_HOLD",
          unitsAvailable: 0,
        },
      }),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect(putZeroUnits.status).toBe(200);

    // Check [day1, day4) -> unavailable with blockedDates [day2, day3]
    const blockedRes = await roomAvailabilityGet(
      makeNextRequest(`/api/rooms/${testRoomId}/availability?checkIn=${day1}&checkOut=${day4}`),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect(blockedRes.status).toBe(200);
    const blockedBody = await blockedRes.json();
    expect(blockedBody.data.available).toBe(false);
    expect(blockedBody.data.blockedDates).toEqual([day2, day3]);

    // Check [day1, day2) -> available (checkOut is exclusive!)
    const day1OnlyRes = await roomAvailabilityGet(
      makeNextRequest(`/api/rooms/${testRoomId}/availability?checkIn=${day1}&checkOut=${day2}`),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect((await day1OnlyRes.json()).data.available).toBe(true);

    // Attempting room enquiry across [day1, day4) returns 409
    const blockedEnquiry = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Blocked Date Guest",
          contactNumber: "+91 98765 00001",
          checkInDate: day1,
          checkOutDate: day4,
          guestsCount: 2,
        },
      })
    );
    expect(blockedEnquiry.status).toBe(409);
    const blockedEnqBody = await blockedEnquiry.json();
    expect(blockedEnqBody.error.code).toBe("DATES_UNAVAILABLE");

    // Re-open day2 & day3
    await roomAvailabilityPut(
      makeNextRequest(`/api/rooms/${testRoomId}/availability`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
          startDate: day2,
          endDate: day3,
          status: "AVAILABLE",
          unitsAvailable: 2,
        },
      }),
      { params: Promise.resolve({ id: testRoomId }) }
    );

    const reopenedRes = await roomAvailabilityGet(
      makeNextRequest(`/api/rooms/${testRoomId}/availability?checkIn=${day1}&checkOut=${day4}`),
      { params: Promise.resolve({ id: testRoomId }) }
    );
    expect((await reopenedRes.json()).data.available).toBe(true);
  });

  it("rejects past dates, invalid ranges, maxOccupancy overflow, missing/inactive rooms, and duplicates", async () => {
    const past = pastIstDate(1);
    const d1 = futureIstDate(20);
    const d2 = futureIstDate(22);

    // Past check-in
    const pastRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Past Guest",
          contactNumber: "9876500002",
          checkInDate: past,
          checkOutDate: d1,
          guestsCount: 2,
        },
      })
    );
    expect(pastRes.status).toBe(400);

    // checkOut <= checkIn
    const reversedRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Reversed Guest",
          contactNumber: "9876500002",
          checkInDate: d2,
          checkOutDate: d1,
          guestsCount: 2,
        },
      })
    );
    expect(reversedRes.status).toBe(400);

    // Exceeds maxOccupancy (3)
    const overOccRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Large Group",
          contactNumber: "9876500003",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 4,
        },
      })
    );
    expect(overOccRes.status).toBe(400);
    expect((await overOccRes.json()).error.code).toBe("MAX_OCCUPANCY_EXCEEDED");

    // Missing roomId -> 404
    const missingRoomRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: "non-existent-room-id",
          guestName: "Missing Room",
          contactNumber: "9876500004",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
        },
      })
    );
    expect(missingRoomRes.status).toBe(404);

    // Inactive roomId -> 409
    const inactiveRoomRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: inactiveRoomId,
          guestName: "Inactive Room",
          contactNumber: "9876500005",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
        },
      })
    );
    expect(inactiveRoomRes.status).toBe(409);

    // Valid enquiry -> 201 PENDING (use fresh IP / reset rate limiter)
    resetRateLimiter();
    const validRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Subhankar Pal",
          contactNumber: "+91 98765-00010",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
          specialRequirements: "Early check-in if possible\nExtra pillow",
        },
      })
    );
    expect(validRes.status).toBe(201);
    const validBody = await validRes.json();
    createdEnquiryIds.push(validBody.data.id);
    expect(validBody.data.status).toBe("PENDING");
    expect(validBody.data.referenceCode).toMatch(/^RLX-RM-/);

    // Duplicate overlapping active enquiry (same normalized phone + roomId) -> 409
    const dupRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Subhankar Pal",
          contactNumber: "+919876500010",
          checkInDate: futureIstDate(21),
          checkOutDate: futureIstDate(23),
          guestsCount: 2,
        },
      })
    );
    expect(dupRes.status).toBe(409);
    const dupBody = await dupRes.json();
    expect(dupBody.error.code).toBe("DUPLICATE_ENQUIRY");
    expect(dupBody.error.details.existingReferenceCode).toBe(validBody.data.referenceCode);

    // Admin updates enquiry PENDING -> CONTACTED (with internalNotes) -> CONFIRMED (preserving internalNotes)
    const contactedRes = await roomEnquiryPatch(
      makeNextRequest(`/api/room-enquiries/${validBody.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          status: "CONTACTED",
          internalNotes: "Called guest, discussed family AC suite availability.",
        },
      }),
      { params: Promise.resolve({ id: validBody.data.id }) }
    );
    expect(contactedRes.status).toBe(200);
    const contactedBody = await contactedRes.json();
    expect(contactedBody.data.status).toBe("CONTACTED");
    expect(contactedBody.data.internalNotes).toBe(
      "Called guest, discussed family AC suite availability."
    );
    expect(contactedBody.data.handledByAdminId).toBeTruthy();

    const confirmedRes = await roomEnquiryPatch(
      makeNextRequest(`/api/room-enquiries/${validBody.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          status: "CONFIRMED",
        },
      }),
      { params: Promise.resolve({ id: validBody.data.id }) }
    );
    expect(confirmedRes.status).toBe(200);
    const confirmedBody = await confirmedRes.json();
    expect(confirmedBody.data.status).toBe("CONFIRMED");
    expect(confirmedBody.data.internalNotes).toBe(
      "Called guest, discussed family AC suite availability."
    );

    // Admin GET list filters by status
    const listRes = await roomEnquiriesGet(
      makeNextRequest("/api/room-enquiries?status=CONFIRMED", { cookie: adminCookie })
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.data.some((e: { id: string }) => e.id === validBody.data.id)).toBe(true);

    // Cancelling allows re-enquiring for the same dates; general enquiry (roomId: null) also blocks duplicates
    await roomEnquiryPatch(
      makeNextRequest(`/api/room-enquiries/${validBody.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "CANCELLED" },
      }),
      { params: Promise.resolve({ id: validBody.data.id }) }
    );

    resetRateLimiter();
    const reEnquiryRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: testRoomId,
          guestName: "Subhankar Pal",
          contactNumber: "+919876500010",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
        },
      })
    );
    expect(reEnquiryRes.status).toBe(201);
    createdEnquiryIds.push((await reEnquiryRes.json()).data.id);

    const generalRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: null,
          guestName: "General Stay Guest",
          contactNumber: "9876500099",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
        },
      })
    );
    expect(generalRes.status).toBe(201);
    createdEnquiryIds.push((await generalRes.json()).data.id);

    const generalDupRes = await roomEnquiriesPost(
      makeNextRequest("/api/room-enquiries", {
        method: "POST",
        body: {
          roomId: null,
          guestName: "General Stay Guest",
          contactNumber: "9876500099",
          checkInDate: d1,
          checkOutDate: d2,
          guestsCount: 2,
        },
      })
    );
    expect(generalDupRes.status).toBe(409);
  });

  it("handles table reservation validation, duplicates, and admin status/notes preservation", async () => {
    const prefDate = futureIstDate(5);

    // Past date -> 400
    const pastRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        body: {
          diningAreaId: testDiningAreaId,
          guestName: "Past Diner",
          contactNumber: "9876500020",
          preferredDate: pastIstDate(1),
          preferredTime: "20:00",
          guestsCount: 4,
        },
      })
    );
    expect(pastRes.status).toBe(400);

    // Missing diningAreaId -> 404
    const missingAreaRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        body: {
          diningAreaId: "missing-area",
          guestName: "Missing Diner",
          contactNumber: "9876500020",
          preferredDate: prefDate,
          preferredTime: "20:00",
          guestsCount: 4,
        },
      })
    );
    expect(missingAreaRes.status).toBe(404);

    // Inactive diningAreaId -> 409
    const inactiveAreaRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        body: {
          diningAreaId: inactiveDiningAreaId,
          guestName: "Closed Diner",
          contactNumber: "9876500020",
          preferredDate: prefDate,
          preferredTime: "20:00",
          guestsCount: 4,
        },
      })
    );
    expect(inactiveAreaRes.status).toBe(409);

    // Valid reservation -> 201 PENDING
    const createdRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        body: {
          diningAreaId: testDiningAreaId,
          guestName: "Mousumi Chatterjee",
          contactNumber: "+91 98765 00030",
          preferredDate: prefDate,
          preferredTime: "20:30",
          guestsCount: 6,
          additionalRequests: "Corner cottage table for family anniversary.",
        },
      })
    );
    expect(createdRes.status).toBe(201);
    const createdBody = await createdRes.json();
    createdReservationIds.push(createdBody.data.id);
    expect(createdBody.data.status).toBe("PENDING");
    expect(createdBody.data.referenceCode).toMatch(/^RLX-TB-/);

    // Duplicate reservation -> 409
    const dupRes = await reservationsPost(
      makeNextRequest("/api/reservations", {
        method: "POST",
        body: {
          diningAreaId: testDiningAreaId,
          guestName: "Mousumi Chatterjee",
          contactNumber: "+919876500030",
          preferredDate: prefDate,
          preferredTime: "20:30",
          guestsCount: 6,
        },
      })
    );
    expect(dupRes.status).toBe(409);

    // Admin workflow preserving internalNotes
    const step1 = await reservationPatch(
      makeNextRequest(`/api/reservations/${createdBody.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
          status: "CONTACTED",
          internalNotes: "Reserved Cottage #2.",
        },
      }),
      { params: Promise.resolve({ id: createdBody.data.id }) }
    );
    expect(step1.status).toBe(200);

    const step2 = await reservationPatch(
      makeNextRequest(`/api/reservations/${createdBody.data.id}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "CONFIRMED" },
      }),
      { params: Promise.resolve({ id: createdBody.data.id }) }
    );
    const step2Body = await step2.json();
    expect(step2Body.data.status).toBe("CONFIRMED");
    expect(step2Body.data.internalNotes).toBe("Reserved Cottage #2.");

    const listRes = await reservationsGet(
      makeNextRequest("/api/reservations?status=CONFIRMED", { cookie: adminCookie })
    );
    expect(
      (await listRes.json()).data.some((r: { id: string }) => r.id === createdBody.data.id)
    ).toBe(true);

    // Contact message partial update preserves internalNotes
    const contactCreate = await contactPost(
      makeNextRequest("/api/contact", {
        method: "POST",
        body: {
          senderName: "Arnab Mitra",
          contactNumber: "9876500040",
          message: "Enquiring about group lunch arrangements for 20 people.",
        },
      })
    );
    expect(contactCreate.status).toBe(201);
    const contactId = (await contactCreate.json()).data.id;
    createdContactIds.push(contactId);

    await contactPatch(
      makeNextRequest(`/api/contact/${contactId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "CONTACTED", internalNotes: "Shared menu options." },
      }),
      { params: Promise.resolve({ id: contactId }) }
    );

    const contactResolved = await contactPatch(
      makeNextRequest(`/api/contact/${contactId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "RESOLVED" },
      }),
      { params: Promise.resolve({ id: contactId }) }
    );
    const resolvedBody = await contactResolved.json();
    expect(resolvedBody.data.status).toBe("RESOLVED");
    expect(resolvedBody.data.internalNotes).toBe("Shared menu options.");
  });
});
