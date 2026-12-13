import type { Metadata } from "next";
import { AirVent, BedDouble, Check, DoorOpen, Users } from "lucide-react";
import { RoomEnquiryForm, SelectRoomForEnquiryButton } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SlotImage,
  buttonVariants,
} from "@/components/ui";
import { prisma } from "@/lib/db";
import {
  isValidImageSlotKey,
  resolveImageSlots,
  type ImageSlotKey,
} from "@/lib/image-slots";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rooms & Family AC Accommodation",
  description:
    "Explore comfortable family AC rooms at Relax in Tehatta, Nadia, West Bengal. Check date-range availability and submit a stay enquiry.",
};

interface RoomView {
  id: string;
  name: string;
  roomNumber: string | null;
  slug: string;
  description: string;
  isAc: boolean;
  bedConfiguration: string;
  maxOccupancy: number | null;
  totalUnits: number | null;
  facilities: string[];
  photos: string[];
  imageSlotKey: string | null;
  pricePerNight: number | null;
  priceNote: string | null;
  availabilityNote: string | null;
}

const FALLBACK_ROOMS: RoomView[] = [
  {
    id: "fallback-family-ac-room",
    name: "Family AC Room",
    roomNumber: null,
    slug: "family-ac-room",
    description:
      "Comfortable air-conditioned family accommodation at Relax, Tehatta, designed for restful overnight stays and peaceful weekend visits with convenient access to all dining spaces.",
    isAc: true,
    bedConfiguration: "Double / Family Bed Setup (Confirmed on enquiry)",
    maxOccupancy: null,
    totalUnits: null,
    facilities: [
      "Air Conditioning",
      "En-suite Bathroom",
      "Fresh Linens",
      "On-site Dining Access",
      "Parking Space",
    ],
    photos: ["/placeholders/rooms.svg"],
    imageSlotKey: "rooms",
    pricePerNight: null,
    priceNote: "Tariff available on enquiry",
    availabilityNote: "Confirmed on enquiry by Relax staff",
  },
  {
    id: "fallback-deluxe-ac-family-suite",
    name: "Deluxe AC Family Suite",
    roomNumber: null,
    slug: "deluxe-ac-family-suite",
    description:
      "Spacious air-conditioned accommodation suited for families seeking extra comfort and calm surroundings in Tehatta, with attentive hospitality from the Relax team.",
    isAc: true,
    bedConfiguration: "Spacious Family Bedding (Confirmed on enquiry)",
    maxOccupancy: null,
    totalUnits: null,
    facilities: [
      "Air Conditioning",
      "Spacious Seating Corner",
      "En-suite Bathroom",
      "Room Dining Support",
      "On-site Parking",
    ],
    photos: ["/placeholders/rooms.svg"],
    imageSlotKey: "rooms",
    pricePerNight: null,
    priceNote: "Tariff available on enquiry",
    availabilityNote: "Confirmed on enquiry by Relax staff",
  },
];

async function loadRoomsPageData() {
  try {
    const [rows, slotsSetting] = await Promise.all([
      prisma.room.findMany({
        where: { isAvailable: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          roomNumber: true,
          slug: true,
          description: true,
          isAc: true,
          bedConfiguration: true,
          maxOccupancy: true,
          totalUnits: true,
          facilities: true,
          photos: true,
          imageSlotKey: true,
          pricePerNight: true,
          priceNote: true,
          availabilityNote: true,
        },
      }),
      prisma.websiteSetting.findUnique({
        where: { key: "images.slots" },
        select: { valueJson: true },
      }),
    ]);

    const rooms: RoomView[] = rows.map((r) => ({
      ...r,
      pricePerNight: r.pricePerNight !== null ? Number(r.pricePerNight) : null,
    }));

    return {
      rooms,
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      hasRealIds: rooms.length > 0,
      dbFailed: false,
    };
  } catch {
    return {
      rooms: FALLBACK_ROOMS,
      imageSlots: resolveImageSlots(null),
      hasRealIds: false,
      dbFailed: true,
    };
  }
}

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string }>;
}) {
  const params = await searchParams;
  const { rooms, imageSlots, hasRealIds } = await loadRoomsPageData();

  const formRooms = hasRealIds
    ? rooms.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        isAc: r.isAc,
        maxOccupancy: r.maxOccupancy,
        pricePerNight: r.pricePerNight,
        priceNote: r.priceNote,
      }))
    : [];

  const initialRoomId =
    params?.room && formRooms.some((r) => r.id === params.room)
      ? params.room
      : null;

  return (
    <div className="pb-16">
      <PageHeader
        title="Rooms & Family AC Accommodation"
        description="Restful air-conditioned family rooms in Tehatta with direct access to Relax's dining halls, cottage seating, and garden lawn. Check date availability and submit a stay enquiry."
        action={
          <a
            href="#room-enquiry"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Check Availability &amp; Enquire
          </a>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
              Comfortable Stays in Tehatta
            </h2>
            <p className="text-sm leading-relaxed text-[#5C534B] sm:text-base">
              All stay enquiries are personally reviewed by our hospitality team. Tariffs
              and room allocation are confirmed transparently upon enquiry unless listed
              directly below.
            </p>
          </div>
          <p className="text-xs font-medium text-[#5C534B]">
            {rooms.length} room categor{rooms.length === 1 ? "y" : "ies"} available for
            enquiry
          </p>
        </div>

        {rooms.length === 0 ? (
          <EmptyState
            title="Rooms are currently being updated"
            description="You can still send a stay enquiry below and our team in Tehatta will share current room options directly."
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            {rooms.map((room) => {
              const slotKey: ImageSlotKey =
                room.imageSlotKey && isValidImageSlotKey(room.imageSlotKey)
                  ? room.imageSlotKey
                  : "rooms";
              const slot = imageSlots[slotKey];
              const customPhoto = room.photos.find(
                (p) => p && !p.startsWith("/placeholders/")
              );
              const primaryPhoto =
                customPhoto || slot?.imageUrl || room.photos[0] || undefined;

              const tariffLabel =
                room.pricePerNight !== null
                  ? `₹${room.pricePerNight.toLocaleString("en-IN")} / night`
                  : room.priceNote || "Tariff available on enquiry";

              const unitsLabel =
                room.totalUnits !== null
                  ? `${room.totalUnits} unit${room.totalUnits === 1 ? "" : "s"}`
                  : "Availability confirmed on enquiry";

              const occupancyLabel =
                room.maxOccupancy !== null
                  ? `Up to ${room.maxOccupancy} guests`
                  : "Occupancy confirmed on enquiry";

              return (
                <Card key={room.id} elevated className="flex flex-col overflow-hidden">
                  <SlotImage
                    slotKey={slotKey}
                    src={primaryPhoto}
                    alt={`${room.name} at Relax, Tehatta`}
                    aspectRatio="4:3"
                  />

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <CardHeader>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          {room.isAc && (
                            <Badge variant="sage">
                              <AirVent className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Air-Conditioned</span>
                            </Badge>
                          )}
                          <Badge variant="outline">
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{occupancyLabel}</span>
                          </Badge>
                          {room.roomNumber && (
                            <Badge variant="default">Room {room.roomNumber}</Badge>
                          )}
                        </div>
                        <CardTitle className="text-2xl">{room.name}</CardTitle>
                        <CardDescription>{room.description}</CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-5">
                        <dl className="grid gap-3 rounded-lg border border-[#E6DDD0] bg-[#F5EFE6] p-4 text-sm sm:grid-cols-2">
                          <div className="flex items-start gap-2">
                            <BedDouble
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]"
                              aria-hidden="true"
                            />
                            <div>
                              <dt className="text-xs text-[#5C534B]">
                                Bed Configuration
                              </dt>
                              <dd className="font-medium text-[#4A3728]">
                                {room.bedConfiguration}
                              </dd>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <DoorOpen
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]"
                              aria-hidden="true"
                            />
                            <div>
                              <dt className="text-xs text-[#5C534B]">Units</dt>
                              <dd className="font-medium text-[#4A3728]">
                                {unitsLabel}
                              </dd>
                            </div>
                          </div>
                        </dl>

                        {room.facilities.length > 0 && (
                          <div className="space-y-2">
                            <h3 className="font-serif text-base font-semibold text-[#4A3728]">
                              Room Facilities
                            </h3>
                            <ul className="grid grid-cols-1 gap-2 text-sm text-[#4A3728] sm:grid-cols-2">
                              {room.facilities.map((facility) => (
                                <li key={facility} className="flex items-center gap-2">
                                  <Check
                                    className="h-4 w-4 shrink-0 text-[#4B5941]"
                                    aria-hidden="true"
                                  />
                                  <span>{facility}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {room.availabilityNote && (
                          <p className="text-xs text-[#5C534B]">
                            Note: {room.availabilityNote}
                          </p>
                        )}
                      </CardContent>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6DDD0] px-6 py-4">
                      <div>
                        <p className="text-xs text-[#5C534B]">Tariff</p>
                        <p className="font-serif text-lg font-semibold text-[#4A3728]">
                          {tariffLabel}
                        </p>
                      </div>
                      {hasRealIds ? (
                        <SelectRoomForEnquiryButton
                          roomId={room.id}
                          roomName={room.name}
                          variant="primary"
                        />
                      ) : (
                        <a
                          href="#room-enquiry"
                          className={buttonVariants({ variant: "primary", size: "md" })}
                        >
                          Check Dates &amp; Enquire
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="room-enquiry"
        className="border-t border-[#E6DDD0] bg-[#FAF6F0]/60 py-14 scroll-mt-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <RoomEnquiryForm rooms={formRooms} initialRoomId={initialRoomId} />
        </div>
      </section>
    </div>
  );
}
