"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { PUBLIC_NAV_LINKS } from "./Header";

export interface FooterBusinessInfo {
  name: string;
  tagline: string;
  addressLine: string;
  locality: string;
  district: string;
  state: string;
  country: string;
  postalCode?: string | null;
  phonePrimary?: string | null;
  whatsappNumber?: string | null;
  emailPublic?: string | null;
  openingHoursSummary?: string | null;
  googleMapsUrl?: string | null;
}

export interface FooterSocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

export interface FooterProps {
  businessInfo: FooterBusinessInfo;
  socialLinks: FooterSocialLink[];
}

export function Footer({ businessInfo, socialLinks }: FooterProps) {
  const pathname = usePathname() || "/";

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const locationString = [
    businessInfo.addressLine,
    businessInfo.postalCode ? `PIN ${businessInfo.postalCode}` : null,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <footer className="border-t border-[#D5C8B6] bg-[#36271C] text-[#F5EFE6]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4 lg:col-span-1">
            <Link
              href="/"
              className="inline-block font-serif text-3xl font-bold tracking-tight text-[#FAF6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B483]"
            >
              {businessInfo.name}
            </Link>
            <p className="text-sm leading-relaxed text-[#E6DDD0]">
              {businessInfo.tagline}
            </p>
            <p className="text-xs text-[#D5C8B6]">
              {businessInfo.locality}, {businessInfo.district}, {businessInfo.state}
            </p>
          </div>

          <div>
            <h2 className="font-serif text-lg font-semibold text-[#FAF6F0]">
              Explore Relax
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {PUBLIC_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[36px] items-center text-[#E6DDD0] transition-colors hover:text-[#FAF6F0] hover:underline underline-offset-4"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-serif text-lg font-semibold text-[#FAF6F0]">
              Location &amp; Hours
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#E6DDD0]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
                <span>{locationString}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
                <span>
                  {businessInfo.openingHoursSummary ||
                    "Hours to be confirmed in CMS"}
                </span>
              </li>
              {businessInfo.phonePrimary ? (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
                  <a
                    href={`tel:${businessInfo.phonePrimary.replace(/\s+/g, "")}`}
                    className="hover:text-[#FAF6F0] hover:underline underline-offset-4"
                  >
                    {businessInfo.phonePrimary}
                  </a>
                </li>
              ) : (
                <li className="flex items-start gap-2.5 text-[#D5C8B6]">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
                  <span>Direct phone to be configured in CMS</span>
                </li>
              )}
              {businessInfo.emailPublic && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
                  <a
                    href={`mailto:${businessInfo.emailPublic}`}
                    className="hover:text-[#FAF6F0] hover:underline underline-offset-4"
                  >
                    {businessInfo.emailPublic}
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#FAF6F0]">
              Visit &amp; Enquiries
            </h2>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dining#reserve-table"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#A44A3F] px-4 py-2 text-sm font-medium text-[#FAF6F0] transition-colors hover:bg-[#8B3D33]"
              >
                Table Reservation Enquiry
              </Link>
              <Link
                href="/rooms#room-enquiry"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D5C8B6]/50 px-4 py-2 text-sm font-medium text-[#FAF6F0] transition-colors hover:border-[#FAF6F0] hover:bg-[#4A3728]"
              >
                Room Stay Enquiry
              </Link>
            </div>

            {(socialLinks.length > 0 || businessInfo.googleMapsUrl) && (
              <div className="pt-1 space-y-2">
                <p className="text-xs font-medium text-[#D5C8B6]">Links</p>
                <ul className="space-y-1.5 text-sm">
                  {socialLinks.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#E6DDD0] hover:text-[#FAF6F0] hover:underline underline-offset-4"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                  {socialLinks.length === 0 && businessInfo.googleMapsUrl && (
                    <li>
                      <a
                        href={businessInfo.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#E6DDD0] hover:text-[#FAF6F0] hover:underline underline-offset-4"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#4A3728] pt-6 text-xs text-[#D5C8B6] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {businessInfo.name}, {businessInfo.locality},{" "}
            {businessInfo.state}.
          </p>
          <div className="flex items-center gap-5">
            <Link
              href="/contact"
              className="hover:text-[#FAF6F0] hover:underline underline-offset-4"
            >
              Contact &amp; Directions
            </Link>
            <Link
              href="/admin"
              className="text-[#D5C8B6]/80 hover:text-[#FAF6F0] hover:underline underline-offset-4"
            >
              Staff CMS
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
