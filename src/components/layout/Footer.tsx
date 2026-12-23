import Link from "next/link";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { FooterShell } from "@/components/layout/FooterShell";
import type {
  PublicBusinessInfo,
  PublicSocialLink,
} from "@/components/sections/public-types";

export interface FooterProps {
  businessInfo: PublicBusinessInfo;
  socialLinks: PublicSocialLink[];
}

export function Footer({ businessInfo, socialLinks }: FooterProps) {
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

  const hasContactChannels = Boolean(
    businessInfo.primaryPhone ||
      businessInfo.whatsappNumber ||
      businessInfo.publicEmail ||
      businessInfo.googleMapsUrl
  );

  return (
    <FooterShell>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div>
              <p className="font-serif text-3xl font-semibold tracking-tight text-[#F5EFE6]">
                {businessInfo.businessName}
              </p>
              {businessInfo.tagline ? (
                <p className="mt-1 text-xs text-[#F5EFE6]/75">
                  {businessInfo.tagline}
                </p>
              ) : null}
            </div>
            <p className="text-sm leading-relaxed text-[#F5EFE6]/85">
              {businessInfo.shortIntro ||
                "Multi-cuisine dining, private cottages, open garden lawn, social lounge, and family AC accommodation in Tehatta, West Bengal."}
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#F5EFE6]">
              Explore
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#F5EFE6]/85">
              <li>
                <Link href="/about" className="hover:text-[#F5EFE6] hover:underline">
                  About Relax
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-[#F5EFE6] hover:underline">
                  Restaurant Menu
                </Link>
              </li>
              <li>
                <Link href="/dining" className="hover:text-[#F5EFE6] hover:underline">
                  Dining Spaces
                </Link>
              </li>
              <li>
                <Link href="/rooms" className="hover:text-[#F5EFE6] hover:underline">
                  Family Rooms
                </Link>
              </li>
              <li>
                <Link href="/bar-social" className="hover:text-[#F5EFE6] hover:underline">
                  Bar &amp; Social
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#F5EFE6] hover:underline">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="hover:text-[#F5EFE6] hover:underline">
                  Guest Reviews
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#F5EFE6] hover:underline">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#F5EFE6]">
              Opening Hours
            </h2>
            {businessInfo.openingHours.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#F5EFE6]/85">
                {businessInfo.openingHours.map((entry, idx) => (
                  <li key={`${entry.label}-${idx}`} className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#F5EFE6]/65" aria-hidden="true" />
                    <div>
                      <span className="font-medium text-[#F5EFE6]">{entry.label}:</span>{" "}
                      <span>{entry.isClosed ? "Closed" : entry.hours}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-[#F5EFE6]/75">
                Opening hours updated in CMS. Reach out via our contact enquiry
                form for seasonal timings.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#F5EFE6]">
              Visit &amp; Connect
            </h2>
            <div className="space-y-2.5 text-sm text-[#F5EFE6]/85">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5EFE6]/70" aria-hidden="true" />
                <span>{fullAddress}</span>
              </div>

              {businessInfo.primaryPhone ? (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[#F5EFE6]/70" aria-hidden="true" />
                  <a
                    href={`tel:${businessInfo.primaryPhone}`}
                    className="hover:text-[#F5EFE6] hover:underline"
                  >
                    {businessInfo.primaryPhone}
                  </a>
                </div>
              ) : null}

              {businessInfo.publicEmail ? (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-[#F5EFE6]/70" aria-hidden="true" />
                  <a
                    href={`mailto:${businessInfo.publicEmail}`}
                    className="break-all hover:text-[#F5EFE6] hover:underline"
                  >
                    {businessInfo.publicEmail}
                  </a>
                </div>
              ) : null}

              {businessInfo.googleMapsUrl ? (
                <div>
                  <a
                    href={businessInfo.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F5EFE6] underline decoration-[#F5EFE6]/45 underline-offset-4 hover:decoration-[#F5EFE6]"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              ) : null}

              {!hasContactChannels ? (
                <p className="text-xs leading-relaxed text-[#F5EFE6]/70">
                  Direct phone, WhatsApp, and map links appear here once
                  configured in the CMS.{" "}
                  <Link href="/contact" className="underline underline-offset-4">
                    Send an enquiry
                  </Link>
                  .
                </p>
              ) : null}
            </div>

            {socialLinks.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center rounded-full border border-[#F5EFE6]/25 px-3 py-1 text-xs font-medium text-[#F5EFE6] transition-colors hover:bg-[#F5EFE6]/10"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#F5EFE6]/15 pt-6 text-xs text-[#F5EFE6]/70 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {businessInfo.businessName}, {businessInfo.locality}. All rights reserved.
          </p>
          {/* Plain anchor avoids Next.js RSC prefetching of /admin/login on public pages */}
          <a
            href="/admin/login"
            className="text-[#F5EFE6]/65 underline decoration-[#F5EFE6]/30 underline-offset-4 transition-colors hover:text-[#F5EFE6]"
          >
            Staff Portal
          </a>
        </div>
      </div>
    </FooterShell>
  );
}
