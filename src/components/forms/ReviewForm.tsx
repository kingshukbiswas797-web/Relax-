"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Clock, Star } from "lucide-react";
import { Button, Input, Select, Textarea, useToast } from "@/components/ui";
import { parseApiError } from "@/components/forms/form-utils";

const VISIT_CONTEXTS = [
  { value: "", label: "Select visit type (optional)" },
  { value: "Family Dining", label: "Family Dining" },
  { value: "Signature Biryani", label: "Signature Biryani" },
  { value: "Cottage Dining", label: "Cottage Dining" },
  { value: "Garden & Lawn", label: "Garden & Lawn" },
  { value: "Family AC Stay", label: "Family AC Stay" },
  { value: "Bar & Social Space", label: "Bar & Social Space" },
  { value: "Celebration / Gathering", label: "Celebration / Gathering" },
];

export function ReviewForm() {
  const { pushToast } = useToast();
  const [guestName, setGuestName] = React.useState("");
  const [guestLocation, setGuestLocation] = React.useState("");
  const [visitContext, setVisitContext] = React.useState("");
  const [rating, setRating] = React.useState<number>(5);
  const [title, setTitle] = React.useState("");
  const [comment, setComment] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [bannerError, setBannerError] = React.useState<{
    status: number;
    message: string;
  } | null>(null);
  const [submittedOk, setSubmittedOk] = React.useState(false);

  function validateClient(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (guestName.trim().length < 2) {
      errors.guestName = "Please enter your name (at least 2 characters).";
    }
    if (rating < 1 || rating > 5) {
      errors.rating = "Please select a rating between 1 and 5 stars.";
    }
    if (comment.trim().length < 10) {
      errors.comment = "Please share a few words about your visit (at least 10 characters).";
    }
    return errors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBannerError(null);
    setSubmittedOk(false);

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: guestName.trim(),
          guestLocation: guestLocation.trim() || null,
          visitContext: visitContext.trim() || null,
          rating,
          title: title.trim() || null,
          comment: comment.trim(),
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        const parsed = parseApiError(
          response.status,
          payload,
          "Could not submit your review."
        );
        setFieldErrors(parsed.fieldErrors);
        setBannerError({ status: parsed.status, message: parsed.message });
        pushToast({
          tone: "error",
          title:
            parsed.status === 429
              ? "Submission limit reached"
              : "Review could not be submitted",
          description: parsed.message,
        });
        return;
      }

      setSubmittedOk(true);
      setTitle("");
      setComment("");
      pushToast({
        tone: "success",
        title: "Thank you for your review",
        description:
          "Your feedback has been received and will appear once reviewed by our moderation team.",
      });
    } catch {
      setBannerError({
        status: 0,
        message: "Network error while submitting your review. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {submittedOk ? (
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
                Review submitted — pending moderation
              </p>
              <p className="text-xs leading-relaxed text-[#2A2A2A]/85">
                Thank you for sharing your experience at Relax. Every guest
                submission enters moderation review by our hospitality team
                before being published on this page.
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
            <p className="text-xs leading-relaxed text-[#2A2A2A]/90">
              {bannerError.message}
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Your Name"
          name="guestName"
          required
          placeholder="Name to display with your review"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          error={fieldErrors.guestName}
        />
        <Input
          label="City / Locality (Optional)"
          name="guestLocation"
          placeholder="e.g., Tehatta, Krishnanagar, Kolkata"
          value={guestLocation}
          onChange={(e) => setGuestLocation(e.target.value)}
          error={fieldErrors.guestLocation}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Experience / Visit Context"
          name="visitContext"
          value={visitContext}
          onChange={(e) => setVisitContext(e.target.value)}
          options={VISIT_CONTEXTS}
        />

        <fieldset className="space-y-1.5">
          <legend className="block text-sm font-medium text-[#4A3728]">
            Overall Rating <span className="text-[#A44A3F]">*</span>
          </legend>
          <div
            role="radiogroup"
            aria-label="Overall rating out of 5 stars"
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#4A3728]/25 bg-[#FAF6F0] px-3 py-1.5"
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const selected = value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  onClick={() => setRating(value)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors hover:bg-[#4A3728]/8 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#A44A3F]"
                >
                  <Star
                    className={`h-5 w-5 ${
                      selected
                        ? "fill-[#A44A3F] text-[#A44A3F]"
                        : "text-[#4A3728]/30"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
            <span className="ml-2 text-xs font-medium text-[#4A3728]">
              {rating} / 5
            </span>
          </div>
          {fieldErrors.rating ? (
            <p role="alert" className="text-xs font-medium text-[#A44A3F]">
              {fieldErrors.rating}
            </p>
          ) : null}
        </fieldset>
      </div>

      <Input
        label="Headline (Optional)"
        name="title"
        placeholder="Summarize your visit in a few words"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={fieldErrors.title}
      />

      <Textarea
        label="Your Feedback"
        name="comment"
        required
        rows={4}
        placeholder="Tell future guests about the food, dining space, hospitality, or your stay..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        error={fieldErrors.comment}
      />

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#2A2A2A]/70">
          Submitted reviews remain pending moderation before appearing publicly.
        </p>
        <Button type="submit" loading={submitting} size="lg">
          {submitting ? "Submitting Review..." : "Submit Review"}
        </Button>
      </div>
    </form>
  );
}
