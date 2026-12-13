"use client";

import * as React from "react";
import {
  AlertCircle,
  CalendarCheck2,
  CalendarSearch,
  CheckCircle2,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormErrorSummary,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import {
  addDaysToDateOnly,
  diffDaysDateOnly,
  type FieldErrorItem,
  getTodayIstDateString,
  isValidEmailAddress,
  isValidPhoneNumber,
  parseApiErrorResponse,
} from "./form-utils";

export interface RoomOption {
  id: string;
  name: string;
  slug: string;
  isAc: boolean;
  maxOccupancy: number | null;
  pricePerNight: number | null;
  priceNote: string | null;
}

export interface RoomEnquiryFormProps {
  rooms: RoomOption[];
  initialRoomId?: string | null;
}

interface AvailabilityState {
  status: "idle" | "loading" | "available" | "unavailable" | "error";
  message?: string;
  blockedDates?: string[];
  checkedKey?: string;
}

interface RoomEnquirySuccessData {
  referenceCode: string;
  status: string;
  roomId: string | null;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
}

const SELECT_ROOM_EVENT = "relax:select-room-enquiry";

export function SelectRoomForEnquiryButton({
  roomId,
  roomName,
  variant = "outline",
}: {
  roomId: string;
  roomName: string;
  variant?: "primary" | "secondary" | "outline";
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="md"
      onClick={() => {
        window.dispatchEvent(
          new CustomEvent(SELECT_ROOM_EVENT, {
            detail: { id: roomId },
          })
        );
        const section = document.getElementById("room-enquiry");
        if (section) {
          section.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        window.setTimeout(() => {
          const selectEl = document.getElementById("room-roomId");
          selectEl?.focus({ preventScroll: true });
        }, 250);
      }}
      aria-label={`Check dates and enquire for ${roomName}`}
    >
      Check Dates &amp; Enquire
    </Button>
  );
}

export function RoomEnquiryForm({
  rooms,
  initialRoomId = null,
}: RoomEnquiryFormProps) {
  const { showToast } = useToast();
  const todayIst = React.useMemo(() => getTodayIstDateString(), []);
  const tomorrowIst = React.useMemo(
    () => addDaysToDateOnly(todayIst, 1),
    [todayIst]
  );
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const [roomId, setRoomId] = React.useState<string>(
    initialRoomId ?? (rooms[0]?.id || "")
  );
  const [guestName, setGuestName] = React.useState("");
  const [contactNumber, setContactNumber] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [checkInDate, setCheckInDate] = React.useState(todayIst);
  const [checkOutDate, setCheckOutDate] = React.useState(tomorrowIst);
  const [guestsCount, setGuestsCount] = React.useState("2");
  const [specialRequirements, setSpecialRequirements] = React.useState("");

  const [availability, setAvailability] = React.useState<AvailabilityState>({
    status: "idle",
  });
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = React.useState<FieldErrorItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedData, setSubmittedData] =
    React.useState<RoomEnquirySuccessData | null>(null);

  React.useEffect(() => {
    function handleSelectRoom(event: Event) {
      const custom = event as CustomEvent<{ id?: string }>;
      if (custom.detail?.id) {
        setRoomId(custom.detail.id);
        setAvailability({ status: "idle" });
        setSubmittedData(null);
      }
    }
    window.addEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
    return () => {
      window.removeEventListener(SELECT_ROOM_EVENT, handleSelectRoom);
    };
  }, []);

  const selectedRoom = React.useMemo(
    () => rooms.find((r) => r.id === roomId) ?? null,
    [rooms, roomId]
  );

  const roomOptions = React.useMemo(
    () => [
      { value: "", label: "Flexible — Any available AC family room" },
      ...rooms.map((room) => ({
        value: room.id,
        label: room.isAc ? `${room.name} (AC)` : room.name,
      })),
    ],
    [rooms]
  );

  function focusErrorSummary() {
    window.setTimeout(() => {
      summaryRef.current?.focus();
    }, 20);
  }

  function validateDateRange(): {
    valid: boolean;
    errors: Record<string, string>;
    summary: FieldErrorItem[];
  } {
    const errors: Record<string, string> = {};
    const summary: FieldErrorItem[] = [];

    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkInDate)) {
      const msg = "Please choose a valid check-in date.";
      errors.checkInDate = msg;
      summary.push({ field: "room-checkInDate", message: msg });
    } else if (checkInDate < todayIst) {
      const msg = "Check-in date cannot be in the past.";
      errors.checkInDate = msg;
      summary.push({ field: "room-checkInDate", message: msg });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkOutDate)) {
      const msg = "Please choose a valid check-out date.";
      errors.checkOutDate = msg;
      summary.push({ field: "room-checkOutDate", message: msg });
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(checkInDate)) {
      const nights = diffDaysDateOnly(checkInDate, checkOutDate);
      if (nights <= 0) {
        const msg = "Check-out date must be after check-in date.";
        errors.checkOutDate = msg;
        summary.push({ field: "room-checkOutDate", message: msg });
      } else if (nights > 30) {
        const msg = "Stay enquiries are limited to 30 nights per request.";
        errors.checkOutDate = msg;
        summary.push({ field: "room-checkOutDate", message: msg });
      }
    }

    return { valid: summary.length === 0, errors, summary };
  }

  async function handleCheckAvailability() {
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.checkInDate;
      delete copy.checkOutDate;
      delete copy.roomId;
      return copy;
    });

    if (!roomId) {
      const msg = "Please select a specific room category to check calendar availability.";
      setFieldErrors((prev) => ({ ...prev, roomId: msg }));
      setAvailability({ status: "error", message: msg });
      return;
    }

    const dateCheck = validateDateRange();
    if (!dateCheck.valid) {
      setFieldErrors((prev) => ({ ...prev, ...dateCheck.errors }));
      setAvailability({
        status: "error",
        message: dateCheck.summary[0]?.message ?? "Please review your dates.",
      });
      return;
    }

    const checkedKey = `${roomId}:${checkInDate}:${checkOutDate}`;
    setAvailability({ status: "loading", checkedKey });

    try {
      const params = new URLSearchParams({
        checkIn: checkInDate,
        checkOut: checkOutDate,
      });
      const response = await fetch(
        `/api/rooms/${encodeURIComponent(roomId)}/availability?${params.toString()}`
      );
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: { available: boolean; reason?: string; blockedDates?: string[] };
      } | null;

      if (!response.ok || !json?.ok || !json.data) {
        const parsedErr = parseApiErrorResponse(
          json,
          "Could not check room availability right now."
        );
        setAvailability({
          status: "error",
          message: parsedErr.message,
          checkedKey,
        });
        return;
      }

      if (json.data.available) {
        setAvailability({
          status: "available",
          message:
            "Dates are open for enquiry. Submit your details below and Relax staff will confirm.",
          blockedDates: [],
          checkedKey,
        });
      } else {
        setAvailability({
          status: "unavailable",
          message:
            json.data.reason ||
            "Selected dates include unavailable or booked nights.",
          blockedDates: json.data.blockedDates ?? [],
          checkedKey,
        });
      }
    } catch {
      setAvailability({
        status: "error",
        message: "Network error while checking availability. Please try again.",
        checkedKey,
      });
    }
  }

  function validateForm(): {
    valid: boolean;
    nextFieldErrors: Record<string, string>;
    nextSummary: FieldErrorItem[];
  } {
    const nextFieldErrors: Record<string, string> = {};
    const nextSummary: FieldErrorItem[] = [];

    if (guestName.trim().length < 2) {
      const msg = "Guest name must be at least 2 characters.";
      nextFieldErrors.guestName = msg;
      nextSummary.push({ field: "room-guestName", message: msg });
    }

    if (!isValidPhoneNumber(contactNumber)) {
      const msg = "Please enter a valid 10 to 15 digit contact number.";
      nextFieldErrors.contactNumber = msg;
      nextSummary.push({ field: "room-contactNumber", message: msg });
    }

    if (guestEmail.trim() && !isValidEmailAddress(guestEmail)) {
      const msg = "Please enter a valid email address.";
      nextFieldErrors.guestEmail = msg;
      nextSummary.push({ field: "room-guestEmail", message: msg });
    }

    const dateCheck = validateDateRange();
    if (!dateCheck.valid) {
      Object.assign(nextFieldErrors, dateCheck.errors);
      nextSummary.push(...dateCheck.summary);
    }

    const parsedGuests = Number(guestsCount);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 30) {
      const msg = "Please enter between 1 and 30 guests.";
      nextFieldErrors.guestsCount = msg;
      nextSummary.push({ field: "room-guestsCount", message: msg });
    } else if (
      selectedRoom?.maxOccupancy !== null &&
      selectedRoom?.maxOccupancy !== undefined &&
      parsedGuests > selectedRoom.maxOccupancy
    ) {
      const msg = `${selectedRoom.name} accommodates up to ${selectedRoom.maxOccupancy} guests.`;
      nextFieldErrors.guestsCount = msg;
      nextSummary.push({ field: "room-guestsCount", message: msg });
    }

    return {
      valid: nextSummary.length === 0,
      nextFieldErrors,
      nextSummary,
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormErrors([]);

    const check = validateForm();
    if (!check.valid) {
      setFieldErrors(check.nextFieldErrors);
      setFormErrors(check.nextSummary);
      focusErrorSummary();
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/room-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: roomId || null,
          guestName: guestName.trim(),
          contactNumber: contactNumber.trim(),
          guestEmail: guestEmail.trim() || null,
          checkInDate,
          checkOutDate,
          guestsCount: Number(guestsCount),
          specialRequirements: specialRequirements.trim() || null,
        }),
      });

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: RoomEnquirySuccessData;
      } | null;

      if (!response.ok || !json?.ok || !json.data) {
        const parsedErr = parseApiErrorResponse(
          json,
          "Unable to submit your room booking enquiry right now."
        );

        const mappedFields: Record<string, string> = {};
        const summaryList: FieldErrorItem[] = [];

        const fieldIdMap: Record<string, string> = {
          roomId: "room-roomId",
          guestName: "room-guestName",
          contactNumber: "room-contactNumber",
          guestEmail: "room-guestEmail",
          checkInDate: "room-checkInDate",
          checkOutDate: "room-checkOutDate",
          guestsCount: "room-guestsCount",
          specialRequirements: "room-specialRequirements",
        };

        for (const [key, msg] of Object.entries(parsedErr.fieldErrors)) {
          mappedFields[key] = msg;
          summaryList.push({ field: fieldIdMap[key], message: msg });
        }

        if (parsedErr.code === "DATES_UNAVAILABLE") {
          setAvailability({
            status: "unavailable",
            message: parsedErr.message,
            blockedDates: parsedErr.blockedDates,
          });
        }

        if (summaryList.length === 0) {
          const detailSuffix =
            parsedErr.blockedDates.length > 0
              ? ` (Unavailable nights: ${parsedErr.blockedDates.join(", ")})`
              : "";
          summaryList.push({
            message: `${parsedErr.message}${detailSuffix}`,
          });
        }

        setFieldErrors(mappedFields);
        setFormErrors(summaryList);
        focusErrorSummary();
        showToast({
          variant: "error",
          title:
            response.status === 409
              ? "Room enquiry could not be accepted"
              : "Please review your enquiry",
          description: parsedErr.message,
        });
        return;
      }

      setSubmittedData(json.data);
      setGuestName("");
      setContactNumber("");
      setGuestEmail("");
      setSpecialRequirements("");
      showToast({
        variant: "success",
        title: "Room booking enquiry received",
        description: `Reference ${json.data.referenceCode} — Pending confirmation by Relax staff.`,
      });
    } catch {
      const msg = "Network error while submitting enquiry. Please try again.";
      setFormErrors([{ message: msg }]);
      focusErrorSummary();
      showToast({
        variant: "error",
        title: "Connection issue",
        description: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedData) {
    const chosenRoom = rooms.find((r) => r.id === submittedData.roomId);
    return (
      <Card elevated className="border-[#7B8B6F]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#4B5941]">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <CardTitle className="text-2xl">
                Enquiry received — Pending confirmation by Relax staff
              </CardTitle>
            </div>
            <Badge variant="pending">Pending Confirmation</Badge>
          </div>
          <CardDescription>
            Your room booking enquiry has been logged. Stay dates are confirmed only
            after our front-desk team verifies availability and contacts you directly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-md border border-[#D5C8B6] bg-[#F5EFE6] p-4">
            <p className="text-xs font-medium text-[#5C534B]">Reference Code</p>
            <p className="mt-1 font-mono text-lg font-semibold tracking-wide text-[#4A3728]">
              {submittedData.referenceCode}
            </p>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#5C534B]">Room Preference</dt>
              <dd className="font-medium text-[#4A3728]">
                {chosenRoom ? chosenRoom.name : "Any available AC room"}
              </dd>
            </div>
            <div className="flex items-center gap-2 text-[#4A3728]">
              <Users className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Guests</dt>
                <dd className="font-medium">{submittedData.guestsCount} guests</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[#4A3728]">
              <CalendarCheck2 className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Check-in</dt>
                <dd className="font-medium">{submittedData.checkInDate}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[#4A3728]">
              <CalendarCheck2 className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Check-out</dt>
                <dd className="font-medium">{submittedData.checkOutDate}</dd>
              </div>
            </div>
          </dl>

          <Button
            type="button"
            variant="outline"
            onClick={() => setSubmittedData(null)}
          >
            Submit Another Room Enquiry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle className="text-2xl">
          Check Availability &amp; Room Booking Enquiry
        </CardTitle>
        <CardDescription>
          Check calendar availability for your stay dates and send an enquiry. Relax
          staff review and confirm every booking personally.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormErrorSummary errors={formErrors} summaryRef={summaryRef} />

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              id="room-roomId"
              label="Room Category"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setAvailability({ status: "idle" });
              }}
              options={roomOptions}
              error={fieldErrors.roomId}
              wrapperClassName="sm:col-span-2"
            />

            <Input
              id="room-checkInDate"
              type="date"
              label="Check-in Date"
              required
              min={todayIst}
              value={checkInDate}
              onChange={(e) => {
                const nextIn = e.target.value;
                setCheckInDate(nextIn);
                if (nextIn && checkOutDate <= nextIn) {
                  setCheckOutDate(addDaysToDateOnly(nextIn, 1));
                }
                setAvailability({ status: "idle" });
              }}
              error={fieldErrors.checkInDate}
            />

            <Input
              id="room-checkOutDate"
              type="date"
              label="Check-out Date"
              required
              min={addDaysToDateOnly(checkInDate || todayIst, 1)}
              value={checkOutDate}
              onChange={(e) => {
                setCheckOutDate(e.target.value);
                setAvailability({ status: "idle" });
              }}
              error={fieldErrors.checkOutDate}
            />
          </div>

          <div className="rounded-lg border border-[#E6DDD0] bg-[#F5EFE6] p-4 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#4A3728]">
                  Live Date-Range Availability Check
                </p>
                <p className="text-xs text-[#5C534B]">
                  Verify whether the selected room has any booked or blocked nights.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleCheckAvailability}
                isLoading={availability.status === "loading"}
                loadingText="Checking..."
              >
                <CalendarSearch className="h-4 w-4" aria-hidden="true" />
                <span>Check Availability</span>
              </Button>
            </div>

            {availability.status === "available" && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-md border border-[#B6C7A8] bg-[#E8EDE4] px-3.5 py-2.5 text-sm text-[#3E5232]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{availability.message}</span>
              </div>
            )}

            {availability.status === "unavailable" && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-[#E0B7B1] bg-[#F8EAE8] px-3.5 py-2.5 text-sm text-[#8B3D33]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-medium">{availability.message}</p>
                  {availability.blockedDates && availability.blockedDates.length > 0 && (
                    <p className="text-xs">
                      Blocked dates: {availability.blockedDates.join(", ")}
                    </p>
                  )}
                </div>
              </div>
            )}

            {availability.status === "error" && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-[#E0B7B1] bg-[#F8EAE8] px-3.5 py-2.5 text-sm text-[#8B3D33]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{availability.message}</span>
              </div>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="room-guestName"
              label="Guest Name"
              required
              autoComplete="name"
              placeholder="e.g., Subhajit Sen"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              error={fieldErrors.guestName}
            />

            <Input
              id="room-contactNumber"
              type="tel"
              label="Phone Number"
              required
              autoComplete="tel"
              placeholder="e.g., +91 98765 43210"
              helperText="10 to 15 digit mobile or phone number"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              error={fieldErrors.contactNumber}
            />

            <Input
              id="room-guestEmail"
              type="email"
              label="Email Address (Optional)"
              autoComplete="email"
              placeholder="you@example.com"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              error={fieldErrors.guestEmail}
            />

            <Input
              id="room-guestsCount"
              type="number"
              label="Number of Guests"
              required
              min={1}
              max={selectedRoom?.maxOccupancy ?? 30}
              helperText={
                selectedRoom?.maxOccupancy
                  ? `Up to ${selectedRoom.maxOccupancy} guests for ${selectedRoom.name}`
                  : "Adults and children staying"
              }
              value={guestsCount}
              onChange={(e) => setGuestsCount(e.target.value)}
              error={fieldErrors.guestsCount}
            />
          </div>

          <Textarea
            id="room-specialRequirements"
            label="Special Requirements (Optional)"
            placeholder="Share arrival time estimates, extra bedding queries, or family stay notes."
            value={specialRequirements}
            onChange={(e) => setSpecialRequirements(e.target.value)}
            error={fieldErrors.specialRequirements}
          />

          <div className="flex flex-col gap-3 border-t border-[#E6DDD0] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#5C534B]">
              Enquiries are marked pending until confirmed by Relax staff. Tariff &amp;
              room allocation are confirmed directly.
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Submitting enquiry..."
            >
              Submit Room Enquiry
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
