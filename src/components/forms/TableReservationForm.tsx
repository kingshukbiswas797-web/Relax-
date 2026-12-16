"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Button, Input, Select, Textarea, useToast } from "@/components/ui";
import type { PublicDiningArea } from "@/components/sections/public-types";
import {
  getTodayIstIso,
  isValidClientEmail,
  isValidClientPhone,
  parseApiError,
} from "@/components/forms/form-utils";

export interface TableReservationFormProps {
  diningAreas: PublicDiningArea[];
  initialDiningAreaId?: string;
}

const TIME_SLOTS = [
  { value: "12:30 PM - Lunch", label: "12:30 PM (Lunch)" },
  { value: "1:30 PM - Lunch", label: "1:30 PM (Lunch)" },
  { value: "2:30 PM - Late Lunch", label: "2:30 PM (Late Lunch)" },
  { value: "5:30 PM - Evening Tea & Snacks", label: "5:30 PM (Evening)" },
  { value: "7:30 PM - Dinner", label: "7:30 PM (Dinner)" },
  { value: "8:30 PM - Dinner", label: "8:30 PM (Dinner)" },
  { value: "9:30 PM - Late Dinner", label: "9:30 PM (Late Dinner)" },
];

export function TableReservationForm({
  diningAreas,
  initialDiningAreaId = "",
}: TableReservationFormProps) {
  const { pushToast } = useToast();
  const reservableAreas = React.useMemo(
    () => diningAreas.filter((area) => area.isReservable),
    [diningAreas]
  );

  const [todayIso] = React.useState<string>(() => getTodayIstIso());
  const [areaOverride, setAreaOverride] = React.useState<{
    base: string;
    value: string;
  } | null>(null);
  const diningAreaId =
    areaOverride && areaOverride.base === initialDiningAreaId
      ? areaOverride.value
      : initialDiningAreaId;
  const setDiningAreaId = (nextValue: string) =>
    setAreaOverride({ base: initialDiningAreaId, value: nextValue });

  const [guestName, setGuestName] = React.useState("");
  const [guestPhone, setGuestPhone] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [reservationDate, setReservationDate] = React.useState(todayIso);
  const [preferredTimeSlot, setPreferredTimeSlot] = React.useState(
    "7:30 PM - Dinner"
  );
  const [partySize, setPartySize] = React.useState("4");
  const [occasion, setOccasion] = React.useState("");
  const [specialRequests, setSpecialRequests] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [bannerError, setBannerError] = React.useState<{
    status: number;
    message: string;
  } | null>(null);
  const [submittedRef, setSubmittedRef] = React.useState<{
    enquiryReference: string;
    reservationDate: string;
    preferredTimeSlot: string;
    partySize: number;
    areaName?: string;
  } | null>(null);

  const selectedArea = React.useMemo(
    () => reservableAreas.find((area) => area.id === diningAreaId) ?? null,
    [reservableAreas, diningAreaId]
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
    if (!reservationDate || reservationDate < todayIso) {
      errors.reservationDate = "Please select today or an upcoming date.";
    }
    if (!preferredTimeSlot.trim()) {
      errors.preferredTimeSlot = "Please choose a preferred dining time slot.";
    }
    const parsedParty = Number.parseInt(partySize, 10);
    if (!Number.isFinite(parsedParty) || parsedParty < 1 || parsedParty > 100) {
      errors.partySize = "Party size must be between 1 and 100 guests.";
    } else if (selectedArea) {
      if (
        selectedArea.minPartySize !== null &&
        parsedParty < selectedArea.minPartySize
      ) {
        errors.partySize = `Minimum party size for ${selectedArea.name} is ${selectedArea.minPartySize} guests.`;
      } else if (
        selectedArea.maxPartySize !== null &&
        parsedParty > selectedArea.maxPartySize
      ) {
        errors.partySize = `Maximum party size for ${selectedArea.name} is ${selectedArea.maxPartySize} guests.`;
      } else if (
        selectedArea.maxPartySize === null &&
        selectedArea.capacity !== null &&
        parsedParty > selectedArea.capacity
      ) {
        errors.partySize = `Party size exceeds configured capacity (${selectedArea.capacity}) for ${selectedArea.name}.`;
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
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diningAreaId: diningAreaId || null,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || null,
          reservationDate,
          preferredTimeSlot: preferredTimeSlot.trim(),
          partySize: Number.parseInt(partySize, 10),
          occasion: occasion.trim() || null,
          specialRequests: specialRequests.trim() || null,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        const parsed = parseApiError(
          response.status,
          payload,
          "Could not submit your table reservation enquiry."
        );
        setFieldErrors(parsed.fieldErrors);
        setBannerError({ status: parsed.status, message: parsed.message });
        pushToast({
          tone: "error",
          title:
            parsed.status === 409
              ? "Active reservation enquiry exists"
              : parsed.status === 429
              ? "Submission limit reached"
              : "Reservation enquiry could not be sent",
          description: parsed.message,
        });
        return;
      }

      const data = payload.data as {
        enquiryReference: string;
        reservationDate: string;
        preferredTimeSlot: string;
        partySize: number;
      };

      setSubmittedRef({
        enquiryReference: data.enquiryReference,
        reservationDate: data.reservationDate,
        preferredTimeSlot: data.preferredTimeSlot,
        partySize: data.partySize,
        areaName: selectedArea?.name,
      });

      pushToast({
        tone: "success",
        title: `Enquiry received (Ref: ${data.enquiryReference})`,
        description: "Pending confirmation by our Tehatta hospitality team.",
      });

      setSpecialRequests("");
      setOccasion("");
    } catch {
      setBannerError({
        status: 0,
        message: "Network error while sending your enquiry. Please try again.",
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
                Request logged for {submittedRef.partySize} guest
                {submittedRef.partySize === 1 ? "" : "s"} on{" "}
                {submittedRef.reservationDate} ({submittedRef.preferredTimeSlot})
                {submittedRef.areaName ? ` in ${submittedRef.areaName}` : ""}.
                Our team will reach out to confirm table availability—submitting
                this form does not automatically confirm a booking.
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
                  ? "Duplicate or Unavailable Enquiry"
                  : bannerError.status === 429
                  ? "Please Pause Before Retrying"
                  : "Please Review Your Enquiry"}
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
          label="Preferred Dining Space"
          name="diningAreaId"
          value={diningAreaId}
          onChange={(e) => setDiningAreaId(e.target.value)}
          error={fieldErrors.diningAreaId}
          options={[
            { value: "", label: "Any available dining space" },
            ...reservableAreas.map((area) => ({
              value: area.id,
              label: area.isAirConditioned ? `${area.name} (AC)` : area.name,
            })),
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Preferred Date"
          name="reservationDate"
          type="date"
          required
          min={todayIso}
          value={reservationDate}
          onChange={(e) => setReservationDate(e.target.value)}
          error={fieldErrors.reservationDate}
        />
        <Select
          label="Preferred Time Slot"
          name="preferredTimeSlot"
          required
          value={preferredTimeSlot}
          onChange={(e) => setPreferredTimeSlot(e.target.value)}
          error={fieldErrors.preferredTimeSlot}
          options={TIME_SLOTS}
        />
        <Input
          label="Party Size (Guests)"
          name="partySize"
          type="number"
          required
          min={1}
          max={100}
          value={partySize}
          onChange={(e) => setPartySize(e.target.value)}
          error={fieldErrors.partySize}
        />
      </div>

      <Input
        label="Occasion (Optional)"
        name="occasion"
        placeholder="Family dinner, birthday, anniversary, casual gathering"
        value={occasion}
        onChange={(e) => setOccasion(e.target.value)}
        error={fieldErrors.occasion}
      />

      <Textarea
        label="Special Requests (Optional)"
        name="specialRequests"
        rows={3}
        placeholder="Seating preference, high chair, celebration notes, or dietary considerations"
        value={specialRequests}
        onChange={(e) => setSpecialRequests(e.target.value)}
        error={fieldErrors.specialRequests}
      />

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#2A2A2A]/70">
          All table requests remain pending until confirmed directly by the Relax team.
        </p>
        <Button type="submit" loading={submitting} size="lg">
          {submitting ? "Sending Enquiry..." : "Request Table Enquiry"}
        </Button>
      </div>
    </form>
  );
}
