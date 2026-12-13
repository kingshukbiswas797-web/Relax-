import Link from "next/link";
import { BedDouble, Check, Snowflake } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  SlotImage,
  buttonVariants,
} from "@/components/ui";
import type { ResolvedImageSlot } from "@/lib/image-slots";
import {
  formatRoomTariff,
  type HomepageSectionsCopy,
  type PublicRoom,
} from "./public-types";

export interface RoomsPreviewProps {
  homepageSections: HomepageSectionsCopy;
  rooms: PublicRoom[];
  roomsSlot: ResolvedImageSlot;
}

export function RoomsPreview({
  homepageSections,
  rooms,
  roomsSlot,
}: RoomsPreviewProps) {
  return (
    <section
      aria-labelledby="rooms-preview-heading"
      className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <h2
              id="rooms-preview-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
            >
              {homepageSections.roomsSectionTitle}
            </h2>
            <p className="text-base leading-relaxed text-[#5C534B]">
              {homepageSections.roomsSectionSubtitle}
            </p>
          </div>
          <Link
            href="/rooms"
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            Explore Rooms &amp; Enquire
          </Link>
        </div>

        {rooms.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Accommodation details are being updated"
              description="Contact Relax directly or open the Rooms page to send an enquiry for family AC stays in Tehatta."
              icon={<BedDouble className="h-5 w-5" aria-hidden="true" />}
              action={
                <Link
                  href="/rooms#room-enquiry"
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  Send Stay Enquiry
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {rooms.map((room) => {
              const photoSrc =
                room.photos.length > 0 && room.photos[0].trim()
                  ? room.photos[0].trim()
                  : roomsSlot.imageUrl;

              return (
                <Card
                  key={room.id}
                  elevated
                  className="flex flex-col overflow-hidden"
                >
                  <SlotImage
                    slotKey="rooms"
                    src={photoSrc}
                    alt={`${room.name} — ${roomsSlot.altText}`}
                    aspectRatio="4:3"
                  />
                  <CardHeader>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {room.isAc && (
                        <Badge variant="sage">
                          <Snowflake className="h-3 w-3" aria-hidden="true" />
                          <span>Air-Conditioned</span>
                        </Badge>
                      )}
                      {room.maxOccupancy !== null && (
                        <Badge variant="outline">
                          Up to {room.maxOccupancy} guests
                        </Badge>
                      )}
                      {room.totalUnits !== null && (
                        <Badge variant="default">
                          {room.totalUnits}{" "}
                          {room.totalUnits === 1 ? "room" : "rooms"} configured
                        </Badge>
                      )}
                    </div>
                    <CardTitle>{room.name}</CardTitle>
                    <p className="text-xs font-medium text-[#4B5941]">
                      {room.bedConfiguration}
                    </p>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-4">
                    <CardDescription>{room.description}</CardDescription>

                    {room.facilities.length > 0 && (
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {room.facilities.slice(0, 6).map((facility) => (
                          <li
                            key={facility}
                            className="flex items-center gap-2 text-xs text-[#2A2A2A]"
                          >
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#4B5941]"
                              aria-hidden="true"
                            />
                            <span>{facility}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>

                  <CardFooter className="flex-wrap justify-between gap-3 bg-[#F5EFE6]/70">
                    <div>
                      <p className="text-sm font-semibold text-[#4A3728]">
                        {formatRoomTariff(room.pricePerNight, room.priceNote)}
                      </p>
                      <p className="text-xs text-[#5C534B]">
                        {room.availabilityNote ||
                          "Availability confirmed on enquiry by Relax staff"}
                      </p>
                    </div>
                    <Link
                      href={`/rooms?room=${encodeURIComponent(room.slug)}#room-enquiry`}
                      className={buttonVariants({ variant: "primary", size: "sm" })}
                    >
                      Check &amp; Enquire
                    </Link>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
