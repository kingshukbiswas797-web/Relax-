"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarSearch,
  Check,
  Clock,
  Snowflake,
  Users,
} from "lucide-react";
import {
  addDaysIso,
  formatPaiseToInr,
  getTodayIstIso,
  parseApiError,
} from "@/components/forms/form-utils";
import { RoomEnquiryForm } from "@/components/forms/RoomEnquiryForm";
import type {
  ImageSlotOverridesMap,
  PublicBusinessInfo,
  PublicRoom,
} from "@/components/sections/public-types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  SlotImage,
} from "@/components/ui";

export interface RoomsPreviewProps {
  title: string;
  subtitle: string;
  rooms: PublicRoom[];
  imageSlotOverrides: ImageSlotOverridesMap;
}

export function RoomsPreview({
  title,
  subtitle,
  rooms,
  imageSlotOverrides,
}: RoomsPreviewProps) {
  return (
    <section className="border-b border-[#4A3728]/15 bg-[#EDE4D7]/45 py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <Badge variant="mocha">Accommodation</Badge>
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
              {title}
            </h2>
            <p className="text-base leading-relaxed text-[#2A2A2A]/85">
              {subtitle}
            </p>
          </div>
          <Link
            href="/rooms"
            className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F] md:self-auto"
          >
            <span>Explore Rooms &amp; Stay Enquiry</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {rooms.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {rooms.slice(0, 2).map((room) => {
              const tariffLabel =
                room.pricePerNightInPaise !== null
                  ? `${formatPaiseToInr(room.pricePerNightInPaise)} / night`
                  : "Tariff shared on enquiry";

              return (
                <Card
                  key={room.id}
                  tone="warm"
                  className="flex flex-col overflow-hidden"
                >
                  <SlotImage
                    slotKey={room.slotKey || "guest_rooms"}
                    overrides={imageSlotOverrides}
                    src={room.imageUrl}
                    alt={room.imageAlt || room.name}
                    aspectRatio="4:3"
                    roundedClassName="rounded-none"
                  />
                  <CardContent className="flex flex-1 flex-col justify-between gap-5 p-6">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {room.isAirConditioned ? (
                          <Badge variant="oat">
                            <Snowflake className="h-3 w-3" aria-hidden="true" />{" "}
                            Air Conditioned
                          </Badge>
                        ) : null}
                        <Badge variant="sage">{room.roomType}</Badge>
                      </div>

                      <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
                        {room.name}
                      </h3>

                      {room.shortDescription ? (
                        <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                          {room.shortDescription}
                        </p>
                      ) : null}

                      {room.amenities.length > 0 ? (
                        <ul className="grid grid-cols-1 gap-1.5 pt-1 text-xs text-[#2A2A2A]/80 sm:grid-cols-2">
                          {room.amenities.slice(0, 4).map((amenity) => (
                            <li key={amenity} className="flex items-center gap-1.5">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[#7B8B6F]"
                                aria-hidden="true"
                              />
                              <span>{amenity}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#4A3728]/10 pt-4">
                      <span className="text-sm font-semibold text-[#4A3728]">
                        {tariffLabel}
                      </span>
                      <Link
                        href={`/rooms?room=${encodeURIComponent(room.id)}#enquire`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#A44A3F] px-4 py-2 text-xs font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                      >
                        <span>Enquire for Stay</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Room categories are being updated"
            description="Accommodation details will appear here once configured in the Relax CMS. You can still contact our team for stay enquiries in Tehatta."
            actionLabel="Contact Relax"
            actionHref="/contact"
          />
        )}
      </div>
    </section>
  );
}

export interface RoomsAvailabilityExplorerProps {
  initialRooms: PublicRoom[];
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
  initialRoomId?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialAvailabilityError?: string;
}

const AVAILABILITY_BADGE_MAP: Record<
  "AVAILABLE" | "LIMITED" | "UNAVAILABLE" | "UNCONFIGURED",
  { label: string; variant: "sage" | "oat" | "rust" }
> = {
  AVAILABLE: { label: "Available for selected dates", variant: "sage" },
  LIMITED: { label: "Limited availability", variant: "oat" },
  UNAVAILABLE: { label: "Unavailable for selected dates", variant: "rust" },
  UNCONFIGURED: {
    label: "Availability confirmed by team on enquiry",
    variant: "oat",
  },
};

export function RoomsAvailabilityExplorer({
  initialRooms,
  businessInfo,
  imageSlotOverrides,
  initialRoomId = "",
  initialCheckIn,
  initialCheckOut,
  initialAvailabilityError,
}: RoomsAvailabilityExplorerProps) {
  const [todayIso] = React.useState<string>(() => getTodayIstIso());
  const [checkIn, setCheckIn] = React.useState(initialCheckIn || todayIso);
  const [checkOut, setCheckOut] = React.useState(
    initialCheckOut || addDaysIso(initialCheckIn || todayIso, 1)
  );
  const [rooms, setRooms] = React.useState<PublicRoom[]>(initialRooms);
  const [checking, setChecking] = React.useState(false);
  const [queryError, setQueryError] = React.useState<string | null>(
    initialAvailabilityError ?? null
  );
  const [selectedRoomId, setSelectedRoomId] = React.useState(initialRoomId);

  async function handleCheckAvailability(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQueryError(null);

    if (!checkIn || checkIn < todayIso) {
      setQueryError("Check-in date cannot be in the past.");
      return;
    }
    if (!checkOut || checkOut <= checkIn) {
      setQueryError("Check-out date must be after check-in date.");
      return;
    }

    setChecking(true);
    try {
      const params = new URLSearchParams({ checkIn, checkOut });
      const res = await fetch(`/api/rooms?${params.toString()}`);
      const payload = await res.json().catch(() => null);

      if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
        const parsed = parseApiError(
          res.status,
          payload,
          "Could not verify room availability for those dates."
        );
        setQueryError(parsed.message);
        return;
      }

      setRooms(payload.data as PublicRoom[]);
    } catch {
      setQueryError("Network error while checking room availability.");
    } finally {
      setChecking(false);
    }
  }

  function handleResetDates() {
    setQueryError(null);
    setRooms(initialRooms);
  }

  return (
    <div className="space-y-14">
      <section className="rounded-2xl border border-[#4A3728]/18 bg-[#FAF6F0] p-5 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A44A3F]">
              <CalendarSearch className="h-4 w-4" aria-hidden="true" />
              <span>Date-Range Availability Checker</span>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl">
              Check Stay Dates
            </h2>
            <p className="text-sm text-[#2A2A2A]/75">
              Preview configured calendar availability for your visit to Tehatta.
              Final room confirmation and tariffs are always verified directly
              by our team.
            </p>
          </div>

          <form
            onSubmit={handleCheckAvailability}
            className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-2xl"
          >
            <Input
              label="Check-in"
              name="availabilityCheckIn"
              type="date"
              min={todayIso}
              value={checkIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                setCheckIn(nextIn);
                if (nextIn && checkOut <= nextIn) {
                  setCheckOut(addDaysIso(nextIn, 1));
                }
              }}
            />
            <Input
              label="Check-out"
              name="availabilityCheckOut"
              type="date"
              min={addDaysIso(checkIn || todayIso, 1)}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
            <div className="flex items-end gap-2">
              <Button
                type="submit"
                loading={checking}
                fullWidth
                className="min-h-[44px]"
              >
                {checking ? "Checking..." : "Check Dates"}
              </Button>
            </div>
          </form>
        </div>

        {queryError ? (
          <div className="mt-5">
            <ErrorState
              title="Invalid Date Selection"
              description={queryError}
              onRetry={handleResetDates}
              retryLabel="Reset dates"
            />
          </div>
        ) : null}

        {(businessInfo.checkInTime || businessInfo.checkOutTime) ? (
          <div className="mt-5 flex flex-wrap gap-4 border-t border-[#4A3728]/10 pt-4 text-xs text-[#2A2A2A]/80">
            {businessInfo.checkInTime ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#4A3728]" aria-hidden="true" />
                Check-in: {businessInfo.checkInTime}
              </span>
            ) : null}
            {businessInfo.checkOutTime ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#4A3728]" aria-hidden="true" />
                Check-out: {businessInfo.checkOutTime}
              </span>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="space-y-6">
        {rooms.length === 0 ? (
          <EmptyState
            title="No room categories are currently published"
            description="Room categories will appear here once enabled by the Relax management team."
            actionLabel="Contact Relax Desk"
            actionHref="/contact"
          />
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {rooms.map((room) => {
              const tariffLabel =
                room.pricePerNightInPaise !== null
                  ? `${formatPaiseToInr(room.pricePerNightInPaise)} / night`
                  : "Tariff shared on enquiry";
              const availabilityBadge = room.availabilitySummary
                ? AVAILABILITY_BADGE_MAP[room.availabilitySummary.status]
                : null;

              return (
                <Card
                  key={room.id}
                  tone="warm"
                  className="flex flex-col overflow-hidden"
                >
                  <SlotImage
                    slotKey={room.slotKey || "guest_rooms"}
                    overrides={imageSlotOverrides}
                    src={room.imageUrl}
                    alt={room.imageAlt || room.name}
                    aspectRatio="4:3"
                    roundedClassName="rounded-none"
                  />
                  <CardContent className="flex flex-1 flex-col justify-between gap-5 p-6">
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {room.isAirConditioned ? (
                          <Badge variant="oat">
                            <Snowflake className="h-3 w-3" aria-hidden="true" />{" "}
                            Air Conditioned
                          </Badge>
                        ) : null}
                        <Badge variant="sage">{room.roomType}</Badge>
                        {availabilityBadge ? (
                          <Badge variant={availabilityBadge.variant}>
                            {availabilityBadge.label}
                          </Badge>
                        ) : null}
                      </div>

                      <h3 className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl">
                        {room.name}
                      </h3>

                      <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                        {room.description || room.shortDescription}
                      </p>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 border-y border-[#4A3728]/10 py-3 text-xs text-[#2A2A2A]/80">
                        {room.bedConfiguration ? (
                          <span className="inline-flex items-center gap-1.5">
                            <BedDouble
                              className="h-4 w-4 text-[#4A3728]"
                              aria-hidden="true"
                            />
                            {room.bedConfiguration}
                          </span>
                        ) : null}
                        {room.maxOccupancy !== null ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Users
                              className="h-4 w-4 text-[#4A3728]"
                              aria-hidden="true"
                            />
                            Up to {room.maxOccupancy} guests
                          </span>
                        ) : null}
                        <span>
                          {room.totalUnits !== null
                            ? `${room.totalUnits} configured unit${room.totalUnits === 1 ? "" : "s"}`
                            : "Unit availability confirmed on enquiry"}
                        </span>
                      </div>

                      {room.amenities.length > 0 ? (
                        <ul className="grid grid-cols-1 gap-2 text-xs text-[#2A2A2A]/85 sm:grid-cols-2">
                          {room.amenities.map((amenity) => (
                            <li key={amenity} className="flex items-center gap-2">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[#7B8B6F]"
                                aria-hidden="true"
                              />
                              <span>{amenity}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#4A3728]/10 pt-4">
                      <div>
                        <p className="text-xs text-[#2A2A2A]/65">Nightly Tariff</p>
                        <p className="text-sm font-semibold text-[#4A3728]">
                          {tariffLabel}
                        </p>
                      </div>

                      <a
                        href="#enquire"
                        onClick={() => setSelectedRoomId(room.id)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-4 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                      >
                        <span>Enquire for This Room</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="enquire"
        className="scroll-mt-24 rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-6 sm:p-8 lg:p-10"
      >
        <div className="mb-6 max-w-2xl space-y-2">
          <Badge variant="rust">Stay Enquiry</Badge>
          <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
            Send a Room Booking Enquiry
          </h2>
          <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
            Share your preferred check-in dates and family guest count. Our
            Tehatta reception team will review availability, confirm tariffs,
            and get in touch—no online payment or automatic reservation is
            charged here.
          </p>
        </div>

        <RoomEnquiryForm
          rooms={rooms}
          initialRoomId={selectedRoomId}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
        />
      </section>
    </div>
  );
}
