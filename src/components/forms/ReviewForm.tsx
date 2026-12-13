"use client";

import * as React from "react";
import { CheckCircle2, ShieldCheck, Star } from "lucide-react";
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
import { type FieldErrorItem, parseApiErrorResponse } from "./form-utils";

const VISIT_CONTEXT_OPTIONS = [
  { value: "", label: "Optional — Select your visit type" },
  { value: "Family Dining", label: "Family Dining" },
  { value: "Signature Biryani", label: "Signature Biryani" },
  { value: "AC Dining", label: "AC Dining" },
  { value: "Cottage Dining", label: "Cottage Dining" },
  { value: "Garden and Lawn", label: "Garden & Lawn" },
  { value: "Room Stay", label: "AC Room Stay" },
  { value: "Bar & Social Space", label: "Bar & Social Space" },
  { value: "Celebration / Gathering", label: "Celebration / Group Gathering" },
];

export function ReviewForm() {
  const { showToast } = useToast();
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const [guestName, setGuestName] = React.useState("");
  const [guestLocation, setGuestLocation] = React.useState("");
  const [visitContext, setVisitContext] = React.useState("");
  const [rating, setRating] = React.useState<number | null>(null);
  const [comment, setComment] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = React.useState<FieldErrorItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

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

    if (guestName.trim().length < 2) {
      const msg = "Your name must be at least 2 characters.";
      nextFieldErrors.guestName = msg;
      nextSummary.push({ field: "rev-guestName", message: msg });
    }

    const cleanedComment = comment.trim();
    if (cleanedComment.length < 10) {
      const msg = "Review comment must be at least 10 characters.";
      nextFieldErrors.comment = msg;
      nextSummary.push({ field: "rev-comment", message: msg });
    } else if (cleanedComment.length > 1500) {
      const msg = "Review comment cannot exceed 1500 characters.";
      nextFieldErrors.comment = msg;
      nextSummary.push({ field: "rev-comment", message: msg });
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
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: guestName.trim(),
          guestLocation: guestLocation.trim() || null,
          visitContext: visitContext.trim() || null,
          rating: rating ?? null,
          comment: comment.trim(),
        }),
      });

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
      } | null;

      if (!response.ok || !json?.ok) {
        const parsedErr = parseApiErrorResponse(
          json,
          "Unable to submit your review right now."
        );

        const mappedFields: Record<string, string> = {};
        const summaryList: FieldErrorItem[] = [];
        const fieldIdMap: Record<string, string> = {
          guestName: "rev-guestName",
          guestLocation: "rev-guestLocation",
          visitContext: "rev-visitContext",
          comment: "rev-comment",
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
          title: "Review could not be submitted",
          description: parsedErr.message,
        });
        return;
      }

      setSubmitted(true);
      setGuestName("");
      setGuestLocation("");
      setVisitContext("");
      setRating(null);
      setComment("");
      showToast({
        variant: "success",
        title: "Review submitted for moderation",
        description:
          "Thank you! Relax staff will review your feedback before publishing.",
      });
    } catch {
      const msg = "Network error while submitting your review. Please try again.";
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

  if (submitted) {
    return (
      <Card elevated className="border-[#7B8B6F]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#4B5941]">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <CardTitle className="text-2xl">
                Thank you for sharing your experience
              </CardTitle>
            </div>
            <Badge variant="pending">Pending Moderation</Badge>
          </div>
          <CardDescription>
            Your review has been received. All guest submissions are reviewed by Relax
            staff before appearing publicly on this page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSubmitted(false)}
          >
            Write Another Review
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle className="text-2xl">Share Your Visit Experience</CardTitle>
        <CardDescription>
          Visited Relax in Tehatta for a meal, gathering, or stay? Share genuine
          feedback with future guests.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormErrorSummary errors={formErrors} summaryRef={summaryRef} />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="rev-guestName"
              label="Your Name"
              required
              autoComplete="name"
              placeholder="e.g., Rituparna Das"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              error={fieldErrors.guestName}
            />

            <Input
              id="rev-guestLocation"
              label="Town or City (Optional)"
              placeholder="e.g., Tehatta, Krishnanagar"
              value={guestLocation}
              onChange={(e) => setGuestLocation(e.target.value)}
              error={fieldErrors.guestLocation}
            />

            <Select
              id="rev-visitContext"
              label="Experience / Visit Context (Optional)"
              value={visitContext}
              onChange={(e) => setVisitContext(e.target.value)}
              options={VISIT_CONTEXT_OPTIONS}
              error={fieldErrors.visitContext}
              wrapperClassName="sm:col-span-2"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#4A3728]">
              Overall Rating (Optional)
            </legend>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const selected = rating !== null && value <= rating;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`Rate ${value} out of 5 stars`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(rating === value ? null : value)}
                    className={[
                      "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border transition-colors cursor-pointer",
                      selected
                        ? "border-[#A44A3F] bg-[#F8EAE8] text-[#A44A3F]"
                        : "border-[#D5C8B6] bg-[#FAF6F0] text-[#5C534B] hover:border-[#4A3728]",
                    ].join(" ")}
                  >
                    <Star
                      className={`h-5 w-5 ${selected ? "fill-[#A44A3F]" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              {rating !== null && (
                <button
                  type="button"
                  onClick={() => setRating(null)}
                  className="ml-1 min-h-[44px] px-2.5 text-xs font-medium text-[#5C534B] underline underline-offset-2 hover:text-[#4A3728] cursor-pointer"
                >
                  Clear rating
                </button>
              )}
            </div>
          </fieldset>

          <Textarea
            id="rev-comment"
            label="Your Review"
            required
            rows={4}
            placeholder="Tell us what stood out about the food, seating, ambience, or hospitality."
            helperText={`${comment.trim().length} / 1500 characters (minimum 10)`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            error={fieldErrors.comment}
          />

          <div className="flex items-start gap-2.5 rounded-md border border-[#D5C8B6] bg-[#F5EFE6] px-4 py-3 text-xs text-[#4A3728]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5941]" aria-hidden="true" />
            <p>
              All submitted reviews are moderated by Relax staff before publication so
              guest testimonials remain authentic and helpful.
            </p>
          </div>

          <div className="flex justify-end border-t border-[#E6DDD0] pt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Submitting review..."
            >
              Submit Review
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
