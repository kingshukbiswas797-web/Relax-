"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Button, Input, Select, Textarea, useToast } from "@/components/ui";
import type { PublicRoom } from "@/components/sections/public-types";
import {
  addDaysIso,
  getTodayIstIso,
  isValidClientEmail,
  isValidClientPhone,
  parseApiError,
} from "@/components/forms/form-utils";

export interface RoomEnquiryFormProps {
  rooms: PublicRoom[];
  initialRoomId?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
}

export function RoomEnquiryForm({
  rooms,
  initialRoomId = "",
  initialCheckIn,
  initialCheckOut,
}: RoomEnquiryFormProps) {
  const { pushToast } = useToast();
  const [todayIso] = React.useState<string>(() => getTodayIstIso());
  const defaultCheckIn = initialCheckIn || todayIso;
  const defaultCheckOut = initialCheckOut || addDaysIso(defaultCheckIn, 1);

  const [roomOverride, setRoomOverride] = React.useState<{
    base: string;
    value: string;
  } | null>(null);
  const [checkInOverride, setCheckInOverride] = React.useState<{
    base: string;
    value: string;
  } | null>(null);
  const [checkOutOverride, setCheckOutOverride] = React.useState<{
    base: string;
    value: string;
  } | null>(null);

  const roomId =
    roomOverride && roomOverride.base === initialRoomId
      ? roomOverride.value
      : initialRoomId;
  const checkInDate =
    checkInOverride && checkInOverride.base === defaultCheckIn
      ? checkInOverride.value
      : defaultCheckIn;
  const checkOutDate =
    checkOutOverride && checkOutOverride.base === defaultCheckOut
      ? checkOutOverride.value
      : defaultCheckOut;

  const setRoomId = (nextValue: string) =>
    setRoomOverride({ base: initialRoomId, value: nextValue });
  const setCheckInDate = (nextValue: string) =>
    setCheckInOverride({ base: defaultCheckIn, value: nextValue });
  const setCheckOutDate = (nextValue: string) =>
    setCheckOutOverride({ base: defaultCheckOut, value: nextValue });

  const [guestName, setGuestName] = React.useState("");
  const [guestPhone, setGuestPhone] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [adultsCount, setAdultsCount] = React.useState("2");
  const [childrenCount, setChildrenCount] = React.useState("0");
  const [roomsRequested, setRoomsRequested] = React.useState("1");
  const [specialRequests, setSpecialRequests] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [bannerError, setBannerError] = React.useState<{
    status: number;
    code: string;
    message: string;
  } | null>(null);
  const [submittedRef, setSubmittedRef] = React.useState<{
    enquiryReference: string;
    checkInDate: string;
    checkOutDate: string;
    roomsRequested: number;
    roomName?: string;
  } | null>(null);

  const selectedRoom = React.useMemo(
    () => rooms.find((r) => r.id === roomId) ?? null,
    [rooms, roomId]
  );

  function validateClient(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (guestName.trim().length < 2) {
      errors.guestName = "Please enter your full name (at least 2 characters).";
    }
    if (!isValidClientPhone(guestPhone)) {
      errors.guestPhone = "Please enter a valid 10 to 15 digit phone number.";
    }
    if (guestEmail.trim() && !isValidClientEmail(guestEmail)) {
      errors.guestEmail = "Please enter a valid email address.";
    }
    if (!checkInDate || checkInDate < todayIso) {
      errors.checkInDate = "Check-in date cannot be in the past.";
    }
    if (!checkOutDate || checkOutDate <= checkInDate) {
      errors.checkOutDate = "Check-out date must be after check-in date.";
    } else {
      const start = new Date(`${checkInDate}T00:00:00Z`).getTime();
      const end = new Date(`${checkOutDate}T00:00:00Z`).getTime();
      const nights = Math.round((end - start) / (24 * 60 * 60 * 1000));
      if (nights > 30) {
        errors.checkOutDate = "Stay enquiries are limited to 30 nights per request.";
      }
    }

    const adults = Number.parseInt(adultsCount, 10);
    const children = Number.parseInt(childrenCount, 10);
    const reqRooms = Number.parseInt(roomsRequested, 10);

    if (!Number.isFinite(adults) || adults < 1 || adults > 40) {
      errors.adultsCount = "At least 1 adult is required (max 40).";
    }
    if (!Number.isFinite(children) || children < 0 || children > 40) {
      errors.childrenCount = "Children count must be 0 or higher.";
    }
    if (!Number.isFinite(reqRooms) || reqRooms < 1 || reqRooms > 20) {
      errors.roomsRequested = "Rooms requested must be between 1 and 20.";
    }

    if (selectedRoom && Object.keys(errors).length === 0) {
      if (selectedRoom.totalUnits !== null && reqRooms > selectedRoom.totalUnits) {
        errors.roomsRequested = `Only ${selectedRoom.totalUnits} unit(s) configured for ${selectedRoom.name}.`;
      }
      if (
        selectedRoom.maxAdults !== null &&
        adults > selectedRoom.maxAdults * reqRooms
      ) {
        errors.adultsCount = `Max ${selectedRoom.maxAdults * reqRooms} adults for ${reqRooms} room(s).`;
      }
      if (
        selectedRoom.maxChildren !== null &&
        children > selectedRoom.maxChildren * reqRooms
      ) {
        errors.childrenCount = `Max ${selectedRoom.maxChildren * reqRooms} children for ${reqRooms} room(s).`;
      }
      if (
        selectedRoom.maxOccupancy !== null &&
        adults + children > selectedRoom.maxOccupancy * reqRooms
      ) {
        errors.adultsCount = `Total guests cannot exceed ${selectedRoom.maxOccupancy * reqRooms} for ${reqRooms} room(s).`;
      }
    }

    return errors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBannerError(null);
    setSubmittedRef(null);

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/room-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: roomId || null,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || null,
          checkInDate,
          checkOutDate,
          adultsCount: Number.parseInt(adultsCount, 10),
          childrenCount: Number.parseInt(childrenCount, 10),
          roomsRequested: Number.parseInt(roomsRequested, 10),
          specialRequests: specialRequests.trim() || null,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        const parsed = parseApiError(
          response.status,
          payload,
          "Could not submit your room enquiry."
        );
        setFieldErrors(parsed.fieldErrors);
        setBannerError({
          status: parsed.status,
          code: parsed.code,
          message: parsed.message,
        });
        pushToast({
          tone: "error",
          title:
            parsed.status === 409
              ? parsed.code === "ROOM_UNAVAILABLE"
                ? "Selected dates are unavailable"
                : "Duplicate enquiry detected"
              : parsed.status === 429
              ? "Submission limit reached"
              : "Room enquiry could not be sent",
          description: parsed.message,
        });
        return;
      }

      const data = payload.data as {
        enquiryReference: string;
        checkInDate: string;
        checkOutDate: string;
        roomsRequested: number;
      };

      setSubmittedRef({
        enquiryReference: data.enquiryReference,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        roomsRequested: data.roomsRequested,
        roomName: selectedRoom?.name,
      });

      pushToast({
        tone: "success",
        title: `Enquiry received (Ref: ${data.enquiryReference})`,
        description: "Pending confirmation by our Tehatta accommodation desk.",
      });

      setSpecialRequests("");
    } catch {
      setBannerError({
        status: 0,
        code: "NETWORK_ERROR",
        message: "Network error while sending your room enquiry. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {submittedRef ? (
        <div
          role="status"
          className="rounded-xl border border-[#7B8B6F] bg-[#7B8B6F]/14 p-4 text-sm text-[#2A2A2A]"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#4A3728]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold text-[#4A3728]">
                Enquiry received (Ref: {submittedRef.enquiryReference}) — pending team confirmation
              </p>
              <p className="text-xs leading-relaxed text-[#2A2A2A]/85">
                Stay enquiry logged for {submittedRef.roomsRequested} room
                {submittedRef.roomsRequested === 1 ? "" : "s"} (
                {submittedRef.checkInDate} to {submittedRef.checkOutDate})
                {submittedRef.roomName ? ` — ${submittedRef.roomName}` : ""}. Our
                hospitality desk will verify availability, share applicable
                tariffs, and confirm directly with you.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {bannerError ? (
        <div
          role="alert"
          className="rounded-xl border border-[#A44A3F] bg-[#A44A3F]/10 p-4 text-sm text-[#2A2A2A]"
        >
          <div className="flex items-start gap-3">
            {bannerError.status === 429 ? (
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]" aria-hidden="true" />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-[#A44A3F]">
                {bannerError.status === 409
                  ? bannerError.code === "ROOM_UNAVAILABLE"
                    ? "Selected Dates Unavailable"
                    : "Duplicate Room Enquiry"
                  : bannerError.status === 429
                  ? "Please Pause Before Retrying"
                  : "Please Review Your Stay Enquiry"}
              </p>
              <p className="text-xs leading-relaxed text-[#2A2A2A]/90">
                {bannerError.message}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Guest Name"
          name="guestName"
          required
          autoComplete="name"
          placeholder="Your full name"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          error={fieldErrors.guestName}
        />
        <Input
          label="Phone Number"
          name="guestPhone"
          type="tel"
          required
          autoComplete="tel"
          placeholder="10-digit mobile number"
          value={guestPhone}
          onChange={(e) => setGuestPhone(e.target.value)}
          error={fieldErrors.guestPhone}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Email Address (Optional)"
          name="guestEmail"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={guestEmail}
          onChange={(e) => setGuestEmail(e.target.value)}
          error={fieldErrors.guestEmail}
        />
        <Select
          label="Preferred Room Category"
          name="roomId"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          error={fieldErrors.roomId}
          options={[
            { value: "", label: "Any suitable AC family room" },
            ...rooms.map((room) => ({
              value: room.id,
              label: room.name,
            })),
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Check-in Date"
          name="checkInDate"
          type="date"
          required
          min={todayIso}
          value={checkInDate}
          onChange={(e) => {
            const nextIn = e.target.value;
            setCheckInDate(nextIn);
            if (nextIn && checkOutDate <= nextIn) {
              setCheckOutDate(addDaysIso(nextIn, 1));
            }
          }}
          error={fieldErrors.checkInDate}
        />
        <Input
          label="Check-out Date"
          name="checkOutDate"
          type="date"
          required
          min={addDaysIso(checkInDate || todayIso, 1)}
          value={checkOutDate}
          onChange={(e) => setCheckOutDate(e.target.value)}
          error={fieldErrors.checkOutDate}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Adults"
          name="adultsCount"
          type="number"
          required
          min={1}
          max={40}
          value={adultsCount}
          onChange={(e) => setAdultsCount(e.target.value)}
          error={fieldErrors.adultsCount}
        />
        <Input
          label="Children"
          name="childrenCount"
          type="number"
          min={0}
          max={40}
          value={childrenCount}
          onChange={(e) => setChildrenCount(e.target.value)}
          error={fieldErrors.childrenCount}
        />
        <Input
          label="Rooms Requested"
          name="roomsRequested"
          type="number"
          required
          min={1}
          max={20}
          value={roomsRequested}
          onChange={(e) => setRoomsRequested(e.target.value)}
          error={fieldErrors.roomsRequested}
        />
      </div>

      <Textarea
        label="Special Requests (Optional)"
        name="specialRequests"
        rows={3}
        placeholder="Expected arrival time, extra bedding needs, ground-floor preference, or family stay notes"
        value={specialRequests}
        onChange={(e) => setSpecialRequests(e.target.value)}
        error={fieldErrors.specialRequests}
      />

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#2A2A2A]/70">
          Enquiries are reviewed manually; tariffs and room confirmation are shared directly by our staff.
        </p>
        <Button type="submit" loading={submitting} size="lg">
          {submitting ? "Sending Enquiry..." : "Submit Stay Enquiry"}
        </Button>
      </div>
    </form>
  );
}
