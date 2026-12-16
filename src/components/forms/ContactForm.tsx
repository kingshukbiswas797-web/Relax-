"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Button, Input, Select, Textarea, useToast } from "@/components/ui";
import {
  isValidClientEmail,
  isValidClientPhone,
  parseApiError,
} from "@/components/forms/form-utils";

const TOPICS = [
  { value: "", label: "General Enquiry" },
  { value: "Dining & Group Events", label: "Dining & Group Events" },
  { value: "Family AC Stay", label: "Family AC Stay" },
  { value: "Garden Lawn Gatherings", label: "Garden Lawn Gatherings" },
  { value: "Bar & Social Space", label: "Bar & Social Space" },
  { value: "Feedback / Other", label: "Feedback / Other" },
];

export function ContactForm() {
  const { pushToast } = useToast();
  const [senderName, setSenderName] = React.useState("");
  const [senderEmail, setSenderEmail] = React.useState("");
  const [senderPhone, setSenderPhone] = React.useState("");
  const [enquiryTopic, setEnquiryTopic] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [bannerError, setBannerError] = React.useState<{
    status: number;
    message: string;
  } | null>(null);
  const [submittedOk, setSubmittedOk] = React.useState(false);

  function validateClient(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (senderName.trim().length < 2) {
      errors.senderName = "Please enter your name (at least 2 characters).";
    }
    if (!senderEmail.trim() && !senderPhone.trim()) {
      errors.senderEmail = "Please provide an email address or a phone number.";
      errors.senderPhone = "Please provide a phone number or an email address.";
    } else {
      if (senderEmail.trim() && !isValidClientEmail(senderEmail)) {
        errors.senderEmail = "Please enter a valid email address.";
      }
      if (senderPhone.trim() && !isValidClientPhone(senderPhone)) {
        errors.senderPhone = "Please enter a valid 10 to 15 digit phone number.";
      }
    }
    if (subject.trim().length < 2) {
      errors.subject = "Please enter a short subject.";
    }
    if (message.trim().length < 10) {
      errors.message = "Please enter your message (at least 10 characters).";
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
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim() || null,
          senderPhone: senderPhone.trim() || null,
          enquiryTopic: enquiryTopic.trim() || null,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        const parsed = parseApiError(
          response.status,
          payload,
          "Could not send your message."
        );
        setFieldErrors(parsed.fieldErrors);
        setBannerError({ status: parsed.status, message: parsed.message });
        pushToast({
          tone: "error",
          title:
            parsed.status === 429
              ? "Submission limit reached"
              : "Message could not be sent",
          description: parsed.message,
        });
        return;
      }

      setSubmittedOk(true);
      setSubject("");
      setMessage("");
      pushToast({
        tone: "success",
        title: "Message received",
        description: "Our Relax team in Tehatta will respond shortly.",
      });
    } catch {
      setBannerError({
        status: 0,
        message: "Network error while sending your message. Please try again.",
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
                Message received — pending team follow-up
              </p>
              <p className="text-xs leading-relaxed text-[#2A2A2A]/85">
                Thank you for writing to Relax in Tehatta. A member of our
                hospitality team will reply using the contact channel you
                provided.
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
          name="senderName"
          required
          autoComplete="name"
          placeholder="Your full name"
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          error={fieldErrors.senderName}
        />
        <Select
          label="Enquiry Topic"
          name="enquiryTopic"
          value={enquiryTopic}
          onChange={(e) => setEnquiryTopic(e.target.value)}
          options={TOPICS}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Phone Number"
          name="senderPhone"
          type="tel"
          autoComplete="tel"
          placeholder="10-digit mobile number"
          hint="Provide at least a phone number or an email address."
          value={senderPhone}
          onChange={(e) => setSenderPhone(e.target.value)}
          error={fieldErrors.senderPhone}
        />
        <Input
          label="Email Address"
          name="senderEmail"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={senderEmail}
          onChange={(e) => setSenderEmail(e.target.value)}
          error={fieldErrors.senderEmail}
        />
      </div>

      <Input
        label="Subject"
        name="subject"
        required
        placeholder="How can our team assist you?"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        error={fieldErrors.subject}
      />

      <Textarea
        label="Message"
        name="message"
        required
        rows={4}
        placeholder="Share your questions regarding dining, events, stays, or directions..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        error={fieldErrors.message}
      />

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#2A2A2A]/70">
          Your enquiry goes straight to our Tehatta hospitality desk.
        </p>
        <Button type="submit" loading={submitting} size="lg">
          {submitting ? "Sending Message..." : "Send Message"}
        </Button>
      </div>
    </form>
  );
}
