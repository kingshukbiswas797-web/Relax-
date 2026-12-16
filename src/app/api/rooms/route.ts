import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { AppError, created, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { checkRoomAvailabilityRange, validateStayDateRange } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { createRoomSchema, optionalBooleanQuerySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function resolveUniqueRoomSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) return explicitSlug;
  const base = slugify(name) || `room-${Date.now()}`;
  const existing = await prisma.room.findUnique({
    where: { slug: base },
    select: { id: true },
  });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(2).toString("hex")}`;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const includeInactive = optionalBooleanQuerySchema.parse(
      sp.get("includeInactive") ?? undefined
    );

    const admin = await getOptionalRequestAdmin(req);
    if (includeInactive && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to include inactive rooms"
      );
    }

    const checkIn = sp.get("checkIn")?.trim() || undefined;
    const checkOut = sp.get("checkOut")?.trim() || undefined;

    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      throw new AppError(
        400,
        "INVALID_DATE",
        "Both checkIn and checkOut query parameters are required when checking room availability."
      );
    }

    if (checkIn && checkOut) {
      validateStayDateRange(checkIn, checkOut);
    }

    const rooms = await prisma.room.findMany({
      where: includeInactive && admin ? undefined : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    if (checkIn && checkOut) {
      const enriched = await Promise.all(
        rooms.map(async (room) => {
          const range = await checkRoomAvailabilityRange(room.id, checkIn, checkOut);
          return {
            ...room,
            availabilitySummary: {
              checkIn: range.checkIn,
              checkOut: range.checkOut,
              nights: range.nights,
              status: range.status,
              minAvailableUnits: range.minAvailableUnits,
              unavailableDates: range.unavailableDates,
            },
          };
        })
      );
      return ok(enriched);
    }

    return ok(rooms);
  } catch (error) {
    return handleRouteError(error, "GET /api/rooms");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req);
    const body = await req.json();
    const parsed = createRoomSchema.parse(body);

    const slug = await resolveUniqueRoomSlug(parsed.name, parsed.slug);

    const room = await prisma.room.create({
      data: {
        name: parsed.name,
        slug,
        roomType: parsed.roomType,
        shortDescription: parsed.shortDescription ?? null,
        description: parsed.description ?? null,
        amenities: parsed.amenities,
        bedConfiguration: parsed.bedConfiguration ?? null,
        totalUnits: parsed.totalUnits ?? null,
        maxAdults: parsed.maxAdults ?? null,
        maxChildren: parsed.maxChildren ?? null,
        maxOccupancy: parsed.maxOccupancy ?? null,
        pricePerNightInPaise: parsed.pricePerNightInPaise ?? null,
        currency: parsed.currency,
        isAirConditioned: parsed.isAirConditioned,
        isBookableOnline: parsed.isBookableOnline,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        imageUrl: parsed.imageUrl ?? null,
        imageAlt: parsed.imageAlt ?? null,
        slotKey: parsed.slotKey ?? null,
        displayOrder: parsed.displayOrder,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
      },
    });

    return created(room);
  } catch (error) {
    return handleRouteError(error, "POST /api/rooms");
  }
}
