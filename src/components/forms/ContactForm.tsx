"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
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
  Textarea,
  useToast,
} from "@/components/ui";
import {
  type FieldErrorItem,
  isValidEmailAddress,
  isValidPhoneNumber,
  parseApiErrorResponse,
} from "./form-utils";

interface ContactSuccessData {
  id: string;
  referenceCode: string;
  senderName: string;
  subject: string | null;
  status: string;
}

export function ContactForm() {
  const { showToast } = useToast();
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const [senderName, setSenderName] = React.useState("");
  const [contactNumber, setContactNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = React.useState<FieldErrorItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedData, setSubmittedData] =
    React.useState<ContactSuccessData | null>(null);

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

    if (senderName.trim().length < 2) {
      const msg = "Your name must be at least 2 characters.";
      nextFieldErrors.senderName = msg;
      nextSummary.push({ field: "contact-senderName", message: msg });
    }

    const hasPhone = contactNumber.trim().length > 0;
    const hasEmail = email.trim().length > 0;

    if (!hasPhone && !hasEmail) {
      const msg = "Please provide at least a phone number or an email address.";
      nextFieldErrors.contactNumber = msg;
      nextSummary.push({ field: "contact-contactNumber", message: msg });
    } else {
      if (hasPhone && !isValidPhoneNumber(contactNumber)) {
        const msg = "Please enter a valid 10 to 15 digit phone number.";
        nextFieldErrors.contactNumber = msg;
        nextSummary.push({ field: "contact-contactNumber", message: msg });
      }
      if (hasEmail && !isValidEmailAddress(email)) {
        const msg = "Please enter a valid email address.";
        nextFieldErrors.email = msg;
        nextSummary.push({ field: "contact-email", message: msg });
      }
    }

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 10) {
      const msg = "Message must be at least 10 characters.";
      nextFieldErrors.message = msg;
      nextSummary.push({ field: "contact-message", message: msg });
    } else if (trimmedMsg.length > 2000) {
      const msg = "Message cannot exceed 2000 characters.";
      nextFieldErrors.message = msg;
      nextSummary.push({ field: "contact-message", message: msg });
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
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim(),
          contactNumber: contactNumber.trim() || null,
          email: email.trim() || null,
          subject: subject.trim() || null,
          message: message.trim(),
        }),
      });

      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: ContactSuccessData;
      } | null;

      if (!response.ok || !json?.ok || !json.data) {
        const parsedErr = parseApiErrorResponse(
          json,
          "Unable to send your message right now."
        );

        const mappedFields: Record<string, string> = {};
        const summaryList: FieldErrorItem[] = [];
        const fieldIdMap: Record<string, string> = {
          senderName: "contact-senderName",
          contactNumber: "contact-contactNumber",
          email: "contact-email",
          subject: "contact-subject",
          message: "contact-message",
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
          title: "Message could not be sent",
          description: parsedErr.message,
        });
        return;
      }

      setSubmittedData(json.data);
      setSenderName("");
      setContactNumber("");
      setEmail("");
      setSubject("");
      setMessage("");
      showToast({
        variant: "success",
        title: "Message received",
        description: `Reference ${json.data.referenceCode} — Our team will follow up shortly.`,
      });
    } catch {
      const msg = "Network error while sending your message. Please try again.";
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
    return (
      <Card elevated className="border-[#7B8B6F]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#4B5941]">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <CardTitle className="text-2xl">
                Message received — Pending review by Relax staff
              </CardTitle>
            </div>
            <Badge variant="pending">Pending Reply</Badge>
          </div>
          <CardDescription>
            Thank you for reaching out to Relax, Tehatta. Our staff will review your
            message and get back to you via your provided contact details.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-md border border-[#D5C8B6] bg-[#F5EFE6] p-4">
            <p className="text-xs font-medium text-[#5C534B]">Reference Code</p>
            <p className="mt-1 font-mono text-lg font-semibold tracking-wide text-[#4A3728]">
              {submittedData.referenceCode}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => setSubmittedData(null)}
          >
            Send Another Message
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevated>
      <CardHeader>
        <CardTitle className="text-2xl">Send Us a Message</CardTitle>
        <CardDescription>
          Questions about group dining, lawn events, catering, or directions to Relax in
          Tehatta? Write to us below.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <FormErrorSummary errors={formErrors} summaryRef={summaryRef} />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              id="contact-senderName"
              label="Your Name"
              required
              autoComplete="name"
              placeholder="e.g., Sourav Mukherjee"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              error={fieldErrors.senderName}
              wrapperClassName="sm:col-span-2"
            />

            <Input
              id="contact-contactNumber"
              type="tel"
              label="Phone Number"
              autoComplete="tel"
              placeholder="e.g., +91 98765 43210"
              helperText="Provide a phone number and/or email address"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              error={fieldErrors.contactNumber}
            />

            <Input
              id="contact-email"
              type="email"
              label="Email Address"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <Input
              id="contact-subject"
              label="Subject (Optional)"
              placeholder="e.g., Family gathering or directions enquiry"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              error={fieldErrors.subject}
              wrapperClassName="sm:col-span-2"
            />
          </div>

          <Textarea
            id="contact-message"
            label="Message"
            required
            rows={5}
            placeholder="Share your question or enquiry details."
            helperText={`${message.trim().length} / 2000 characters (minimum 10)`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            error={fieldErrors.message}
          />

          <div className="flex justify-end border-t border-[#E6DDD0] pt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Sending message..."
            >
              Send Message
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
