import type { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/sanitize";
import { roomCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

function serializeRoom<T extends { pricePerNight: Prisma.Decimal | null }>(room: T) {
  return {
    ...room,
    pricePerNight: room.pricePerNight !== null ? Number(room.pricePerNight) : null,
  };
}

async function resolveUniqueRoomSlug(baseName: string): Promise<string> {
  const base = slugify(baseName, 72);
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.room.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantsUnavailable = searchParams.get("includeUnavailable") === "true";

    let includeUnavailable = false;
    if (wantsUnavailable) {
      const session = await getOptionalAdminSession(req);
      includeUnavailable = Boolean(session);
    }

    const rooms = await prisma.room.findMany({
      where: includeUnavailable ? {} : { isAvailable: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    });

    return apiOk(rooms.map(serializeRoom));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = roomCreateSchema.parse(rawBody);
    const slug = parsed.slug ?? (await resolveUniqueRoomSlug(parsed.name));

    const created = await prisma.room.create({
      data: {
        name: parsed.name,
        roomNumber: parsed.roomNumber ?? null,
        slug,
        description: parsed.description,
        isAc: parsed.isAc,
        bedConfiguration: parsed.bedConfiguration,
        maxOccupancy: parsed.maxOccupancy ?? null,
        totalUnits: parsed.totalUnits ?? null,
        facilities: parsed.facilities,
        photos: parsed.photos,
        imageSlotKey: parsed.imageSlotKey ?? null,
        pricePerNight: parsed.pricePerNight,
        priceNote: parsed.priceNote ?? null,
        isAvailable: parsed.isAvailable,
        availabilityNote: parsed.availabilityNote ?? null,
        isFeatured: parsed.isFeatured,
        displayOrder: parsed.displayOrder,
      },
    });

    return apiOk(serializeRoom(created), undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
