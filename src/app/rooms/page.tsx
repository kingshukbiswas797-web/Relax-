import type { Metadata } from "next";
import { PageHeader } from "@/components/layout";
import { RoomsAvailabilityExplorer } from "@/components/sections";
import { getRoomsPageData } from "@/components/sections/public-data";
import { ErrorState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rooms & Accommodation",
  description:
    "Clean, peaceful family AC rooms and suites at Relax in Tehatta, Nadia, West Bengal. Check configured date-range availability and submit a stay enquiry.",
  alternates: {
    canonical: "/rooms",
  },
};

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawRoom = typeof sp.room === "string" ? sp.room.trim() : "";
  const rawCheckIn = typeof sp.checkIn === "string" ? sp.checkIn.trim() : "";
  const rawCheckOut = typeof sp.checkOut === "string" ? sp.checkOut.trim() : "";

  const result = await getRoomsPageData(
    rawCheckIn && rawCheckOut
      ? { checkIn: rawCheckIn, checkOut: rawCheckOut }
      : undefined
  );

  const { rooms, businessInfo, imageSlotOverrides, availabilityQueryError } =
    result.data;

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow={`${businessInfo.locality}, ${businessInfo.district} • Family Stays`}
        title="Rooms & Accommodation"
        description="Peaceful, air-conditioned family accommodation at Relax in Tehatta—check date availability and send a booking enquiry directly to our reception team."
        action={
          <a
            href="#enquire"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            Enquire for Stay
          </a>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load rooms"
            description={
              result.error ||
              "Accommodation details could not be loaded right now."
            }
          />
        ) : (
          <RoomsAvailabilityExplorer
            initialRooms={rooms}
            businessInfo={businessInfo}
            imageSlotOverrides={imageSlotOverrides}
            initialRoomId={rawRoom}
            initialCheckIn={rawCheckIn || undefined}
            initialCheckOut={rawCheckOut || undefined}
            initialAvailabilityError={availabilityQueryError}
          />
        )}
      </div>
    </div>
  );
}
