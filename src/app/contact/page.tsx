import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { ContactForm, buildWhatsAppHref } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import { getContactPageData } from "@/components/sections/public-data";
import { Badge, Card, CardContent, ErrorState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Location",
  description:
    "Contact Relax in Tehatta, Nadia, West Bengal. Send an enquiry to our team, view opening hours, and access phone, WhatsApp, or Google Maps directions when configured.",
  alternates: {
    canonical: "/contact",
  },
};

export default async function ContactPage() {
  const result = await getContactPageData();
  const { businessInfo, socialLinks } = result.data;

  const addressParts = [
    businessInfo.addressLine,
    businessInfo.locality,
    businessInfo.district,
    businessInfo.state,
    businessInfo.country,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  const fullAddress =
    addressParts.join(", ") +
    (businessInfo.postalCode ? ` - ${businessInfo.postalCode}` : "");

  const whatsappHref = buildWhatsAppHref(
    businessInfo.whatsappNumber,
    `Hello ${businessInfo.businessName}, I have an enquiry regarding dining or stays in ${businessInfo.locality}.`
  );

  const hasDirectContact = Boolean(
    businessInfo.primaryPhone ||
      businessInfo.secondaryPhone ||
      businessInfo.whatsappNumber ||
      businessInfo.publicEmail
  );

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow={`${businessInfo.locality}, ${businessInfo.district} • ${businessInfo.state}`}
        title="Contact & Location"
        description="Reach the Relax hospitality desk in Tehatta for dining questions, group gatherings, family AC stays, or directions."
      />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Live contact details unavailable"
            description={
              result.error ||
              "Configured phone and map details could not be loaded right now, though you can still submit a contact message below."
            }
          />
        ) : null}

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Contact Form */}
          <section className="rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-6 sm:p-8 lg:col-span-7">
            <div className="mb-6 space-y-2">
              <Badge variant="rust">Direct Message</Badge>
              <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
                Send Us an Enquiry
              </h2>
              <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                Leave your phone number or email address along with your
                question, and our team in Tehatta will follow up.
              </p>
            </div>
            <ContactForm />
          </section>

          {/* Location, Channels & Hours */}
          <aside className="space-y-6 lg:col-span-5">
            <Card tone="warm">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-[#4A3728]">
                    Location &amp; Direct Channels
                  </h2>
                </div>

                <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                  {fullAddress}
                </p>

                {hasDirectContact ? (
                  <div className="space-y-3 border-t border-[#4A3728]/10 pt-4 text-sm">
                    {businessInfo.primaryPhone ? (
                      <div className="flex items-center gap-2.5">
                        <Phone
                          className="h-4 w-4 shrink-0 text-[#4A3728]"
                          aria-hidden="true"
                        />
                        <a
                          href={`tel:${businessInfo.primaryPhone}`}
                          className="font-medium text-[#4A3728] hover:underline"
                        >
                          {businessInfo.primaryPhone}
                        </a>
                      </div>
                    ) : null}

                    {businessInfo.secondaryPhone ? (
                      <div className="flex items-center gap-2.5">
                        <Phone
                          className="h-4 w-4 shrink-0 text-[#4A3728]/70"
                          aria-hidden="true"
                        />
                        <a
                          href={`tel:${businessInfo.secondaryPhone}`}
                          className="text-[#2A2A2A]/85 hover:underline"
                        >
                          {businessInfo.secondaryPhone}
                        </a>
                      </div>
                    ) : null}

                    {businessInfo.publicEmail ? (
                      <div className="flex items-center gap-2.5">
                        <Mail
                          className="h-4 w-4 shrink-0 text-[#4A3728]"
                          aria-hidden="true"
                        />
                        <a
                          href={`mailto:${businessInfo.publicEmail}`}
                          className="break-all font-medium text-[#4A3728] hover:underline"
                        >
                          {businessInfo.publicEmail}
                        </a>
                      </div>
                    ) : null}

                    {whatsappHref ? (
                      <div className="pt-1">
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#7B8B6F]/22 px-4 py-2.5 text-sm font-medium text-[#2A2A2A] transition-colors hover:bg-[#7B8B6F]/32"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Message on WhatsApp</span>
                        </a>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#4A3728]/25 bg-[#F5EFE6] p-4 text-xs leading-relaxed text-[#2A2A2A]/75">
                    Phone, WhatsApp, and public email channels are managed in
                    the Relax CMS and will appear here once published. In the
                    meantime, please use the enquiry form alongside.
                  </p>
                )}

                {businessInfo.googleMapsUrl ? (
                  <div className="border-t border-[#4A3728]/10 pt-4">
                    <a
                      href={businessInfo.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#4A3728]/30 px-4 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
                    >
                      <span>Open Directions in Google Maps</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card tone="warm">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl font-semibold text-[#4A3728]">
                    Opening Hours
                  </h2>
                </div>

                {businessInfo.openingHours.length > 0 ? (
                  <ul className="space-y-2 text-sm text-[#2A2A2A]/85">
                    {businessInfo.openingHours.map((entry, idx) => (
                      <li
                        key={`${entry.label}-${idx}`}
                        className="flex items-center justify-between gap-3 border-b border-[#4A3728]/10 pb-2 last:border-b-0 last:pb-0"
                      >
                        <span className="font-medium text-[#4A3728]">
                          {entry.label}
                        </span>
                        <span>{entry.isClosed ? "Closed" : entry.hours}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm leading-relaxed text-[#2A2A2A]/75">
                    Opening hours are updated in the CMS. For table or room
                    requests, please submit an enquiry via{" "}
                    <Link
                      href="/dining#reserve"
                      className="font-medium text-[#A44A3F] underline underline-offset-4"
                    >
                      Dining
                    </Link>{" "}
                    or{" "}
                    <Link
                      href="/rooms#enquire"
                      className="font-medium text-[#A44A3F] underline underline-offset-4"
                    >
                      Rooms
                    </Link>
                    .
                  </p>
                )}

                {socialLinks.length > 0 ? (
                  <div className="space-y-2 border-t border-[#4A3728]/10 pt-4">
                    <p className="text-xs font-semibold text-[#4A3728]">
                      Social Profiles
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {socialLinks.map((link) => (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center rounded-full border border-[#4A3728]/25 bg-[#F5EFE6] px-3.5 py-1 text-xs font-medium text-[#4A3728] hover:bg-[#4A3728]/8"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </aside>
        </div>

        {/* Google Maps Embed — strictly rendered only when configured */}
        {businessInfo.googleMapsEmbedUrl ? (
          <section className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-3">
            <iframe
              title={`${businessInfo.businessName} Tehatta Map`}
              src={businessInfo.googleMapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full rounded-xl border-0 sm:h-96"
            />
          </section>
        ) : null}
      </div>
    </div>
  );
}
