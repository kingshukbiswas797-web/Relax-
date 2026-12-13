"use client";

import * as React from "react";
import { CalendarCheck2, CheckCircle2, Clock, Users } from "lucide-react";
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
  type FieldErrorItem,
  getTodayIstDateString,
  isValidEmailAddress,
  isValidPhoneNumber,
  parseApiErrorResponse,
} from "./form-utils";

export interface DiningAreaOption {
  id: string;
  name: string;
  slug: string;
  isAc: boolean;
  capacity: number | null;
}

export interface TableReservationFormProps {
  diningAreas: DiningAreaOption[];
  initialDiningAreaId?: string | null;
}

interface ReservationSuccessData {
  referenceCode: string;
  status: string;
  diningAreaId: string | null;
  preferredDate: string;
  preferredTime: string;
  guestsCount: number;
}

const PREFERRED_TIME_OPTIONS = [
  { value: "12:00 PM", label: "12:00 PM (Lunch)" },
  { value: "12:30 PM", label: "12:30 PM (Lunch)" },
  { value: "1:00 PM", label: "1:00 PM (Lunch)" },
  { value: "1:30 PM", label: "1:30 PM (Lunch)" },
  { value: "2:00 PM", label: "2:00 PM (Lunch)" },
  { value: "2:30 PM", label: "2:30 PM (Afternoon)" },
  { value: "6:30 PM", label: "6:30 PM (Early Evening)" },
  { value: "7:00 PM", label: "7:00 PM (Evening)" },
  { value: "7:30 PM", label: "7:30 PM (Dinner)" },
  { value: "8:00 PM", label: "8:00 PM (Dinner)" },
  { value: "8:30 PM", label: "8:30 PM (Dinner)" },
  { value: "9:00 PM", label: "9:00 PM (Dinner)" },
  { value: "9:30 PM", label: "9:30 PM (Late Dinner)" },
];

const SELECT_DINING_EVENT = "relax:select-dining-area";

export function SelectDiningSpaceButton({
  diningAreaId,
  diningAreaName,
  variant = "outline",
}: {
  diningAreaId: string;
  diningAreaName: string;
  variant?: "primary" | "secondary" | "outline";
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="md"
      onClick={() => {
        window.dispatchEvent(
          new CustomEvent(SELECT_DINING_EVENT, {
            detail: { id: diningAreaId },
          })
        );
        const section = document.getElementById("reserve-table");
        if (section) {
          section.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        window.setTimeout(() => {
          const selectEl = document.getElementById("res-diningAreaId");
          selectEl?.focus({ preventScroll: true });
        }, 250);
      }}
      aria-label={`Enquire for ${diningAreaName}`}
    >
      Enquire for This Space
    </Button>
  );
}

export function TableReservationForm({
  diningAreas,
  initialDiningAreaId = null,
}: TableReservationFormProps) {
  const { showToast } = useToast();
  const todayIst = React.useMemo(() => getTodayIstDateString(), []);
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const [diningAreaId, setDiningAreaId] = React.useState<string>(
    initialDiningAreaId ?? ""
  );
  const [guestName, setGuestName] = React.useState("");
  const [contactNumber, setContactNumber] = React.useState("");
  const [guestEmail, setGuestEmail] = React.useState("");
  const [preferredDate, setPreferredDate] = React.useState(todayIst);
  const [preferredTime, setPreferredTime] = React.useState("7:30 PM");
  const [guestsCount, setGuestsCount] = React.useState("4");
  const [additionalRequests, setAdditionalRequests] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = React.useState<FieldErrorItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedData, setSubmittedData] =
    React.useState<ReservationSuccessData | null>(null);

  React.useEffect(() => {
    function handleSelectArea(event: Event) {
      const custom = event as CustomEvent<{ id?: string }>;
      if (custom.detail?.id) {
        setDiningAreaId(custom.detail.id);
        setSubmittedData(null);
      }
    }
    window.addEventListener(SELECT_DINING_EVENT, handleSelectArea);
    return () => {
      window.removeEventListener(SELECT_DINING_EVENT, handleSelectArea);
    };
  }, []);

  const areaOptions = React.useMemo(
    () => [
      { value: "", label: "No preference — Any available dining space" },
      ...diningAreas.map((area) => ({
        value: area.id,
        label: area.isAc ? `${area.name} (AC)` : area.name,
      })),
    ],
    [diningAreas]
  );

  function focusErrorSummary() {
    window.setTimeout(() => {
      summaryRef.current?.focus();
    }, 20);
  }

  function validateForm(): {
    valid: boolean;
    nextFieldErrors: Record<string, string>;
    nextSummary: FieldErrorItem[];
  } {
    const nextFieldErrors: Record<string, string> = {};
    const nextSummary: FieldErrorItem[] = [];

    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      const msg = "Guest name must be at least 2 characters.";
      nextFieldErrors.guestName = msg;
      nextSummary.push({ field: "res-guestName", message: msg });
    }

    if (!isValidPhoneNumber(contactNumber)) {
      const msg = "Please enter a valid 10 to 15 digit phone number.";
      nextFieldErrors.contactNumber = msg;
      nextSummary.push({ field: "res-contactNumber", message: msg });
    }

    if (guestEmail.trim() && !isValidEmailAddress(guestEmail)) {
      const msg = "Please enter a valid email address.";
      nextFieldErrors.guestEmail = msg;
      nextSummary.push({ field: "res-guestEmail", message: msg });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      const msg = "Please choose a valid preferred date.";
      nextFieldErrors.preferredDate = msg;
      nextSummary.push({ field: "res-preferredDate", message: msg });
    } else if (preferredDate < todayIst) {
      const msg = "Preferred reservation date cannot be in the past.";
      nextFieldErrors.preferredDate = msg;
      nextSummary.push({ field: "res-preferredDate", message: msg });
    }

    if (!preferredTime.trim() || preferredTime.trim().length < 2) {
      const msg = "Please select a preferred dining time.";
      nextFieldErrors.preferredTime = msg;
      nextSummary.push({ field: "res-preferredTime", message: msg });
    }

    const parsedGuests = Number(guestsCount);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 100) {
      const msg = "Please enter between 1 and 100 guests.";
      nextFieldErrors.guestsCount = msg;
      nextSummary.push({ field: "res-guestsCount", message: msg });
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
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diningAreaId: diningAreaId || null,
          guestName: guestName.trim(),
          contactNumber: contactNumber.trim(),
          guestEmail: guestEmail.trim() || null,
          preferredDate,
          preferredTime: preferredTime.trim(),
          guestsCount: Number(guestsCount),
          additionalRequests: additionalRequests.trim() || null,
        }),
      });

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: ReservationSuccessData;
      } | null;

      if (!response.ok || !json?.ok || !json.data) {
        const parsedErr = parseApiErrorResponse(
          json,
          "Unable to submit your table reservation enquiry right now."
        );

        const mappedFields: Record<string, string> = {};
        const summaryList: FieldErrorItem[] = [];

        const fieldIdMap: Record<string, string> = {
          diningAreaId: "res-diningAreaId",
          guestName: "res-guestName",
          contactNumber: "res-contactNumber",
          guestEmail: "res-guestEmail",
          preferredDate: "res-preferredDate",
          preferredTime: "res-preferredTime",
          guestsCount: "res-guestsCount",
          additionalRequests: "res-additionalRequests",
        };

        for (const [key, msg] of Object.entries(parsedErr.fieldErrors)) {
          mappedFields[key] = msg;
          summaryList.push({ field: fieldIdMap[key], message: msg });
        }

        if (summaryList.length === 0) {
          summaryList.push({ message: parsedErr.message });
        }

        setFieldErrors(mappedFields);
        setFormErrors(summaryList);
        focusErrorSummary();
        showToast({
          variant: "error",
          title:
            response.status === 409
              ? "Active reservation enquiry exists"
              : "Reservation enquiry could not be submitted",
          description: parsedErr.message,
        });
        return;
      }

      setSubmittedData(json.data);
      setGuestName("");
      setContactNumber("");
      setGuestEmail("");
      setAdditionalRequests("");
      showToast({
        variant: "success",
        title: "Table reservation enquiry received",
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
    const chosenArea = diningAreas.find((a) => a.id === submittedData.diningAreaId);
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
            Thank you for requesting a table at Relax, Tehatta. Our dining team will
            review your preference and contact you to confirm seating.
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
            <div className="flex items-center gap-2 text-[#4A3728]">
              <CalendarCheck2 className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Preferred Date</dt>
                <dd className="font-medium">{submittedData.preferredDate}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[#4A3728]">
              <Clock className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Preferred Time</dt>
                <dd className="font-medium">{submittedData.preferredTime}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[#4A3728]">
              <Users className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#5C534B]">Party Size</dt>
                <dd className="font-medium">{submittedData.guestsCount} guests</dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-[#5C534B]">Dining Space Preference</dt>
              <dd className="font-medium text-[#4A3728]">
                {chosenArea ? chosenArea.name : "Any available dining space"}
              </dd>
            </div>
          </dl>

          <Button
            type="button"
            variant="outline"
            onClick={() => setSubmittedData(null)}
          >
            Submit Another Table Enquiry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle className="text-2xl">Table Reservation Enquiry</CardTitle>
        <CardDescription>
          Share your preferred dining zone, date, and party size. Submissions are
          received as enquiries and confirmed directly by Relax staff.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormErrorSummary errors={formErrors} summaryRef={summaryRef} />

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              id="res-diningAreaId"
              label="Preferred Dining Area"
              value={diningAreaId}
              onChange={(e) => setDiningAreaId(e.target.value)}
              options={areaOptions}
              error={fieldErrors.diningAreaId}
              wrapperClassName="sm:col-span-2"
            />

            <Input
              id="res-guestName"
              label="Guest Name"
              required
              autoComplete="name"
              placeholder="e.g., Ananya Chatterjee"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              error={fieldErrors.guestName}
            />

            <Input
              id="res-contactNumber"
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
              id="res-guestEmail"
              type="email"
              label="Email Address (Optional)"
              autoComplete="email"
              placeholder="you@example.com"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              error={fieldErrors.guestEmail}
            />

            <Input
              id="res-guestsCount"
              type="number"
              label="Number of Guests"
              required
              min={1}
              max={100}
              value={guestsCount}
              onChange={(e) => setGuestsCount(e.target.value)}
              error={fieldErrors.guestsCount}
            />

            <Input
              id="res-preferredDate"
              type="date"
              label="Preferred Date"
              required
              min={todayIst}
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              error={fieldErrors.preferredDate}
            />

            <Select
              id="res-preferredTime"
              label="Preferred Time"
              required
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              options={PREFERRED_TIME_OPTIONS}
              error={fieldErrors.preferredTime}
            />
          </div>

          <Textarea
            id="res-additionalRequests"
            label="Additional Requests (Optional)"
            placeholder="Let us know about seating preferences, family celebrations, or dietary notes."
            value={additionalRequests}
            onChange={(e) => setAdditionalRequests(e.target.value)}
            error={fieldErrors.additionalRequests}
          />

          <div className="flex flex-col gap-3 border-t border-[#E6DDD0] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#5C534B]">
              No advance payment required. Our team confirms availability by phone.
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Submitting enquiry..."
            >
              Send Table Enquiry
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
