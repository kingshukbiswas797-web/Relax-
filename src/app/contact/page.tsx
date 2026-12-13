import type { Metadata } from "next";
import {
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { ContactForm } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  UnconfiguredNotice,
  buttonVariants,
} from "@/components/ui";
import { prisma } from "@/lib/db";
import { sanitizeSafeUrl } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Location in Tehatta",
  description:
    "Find Relax in Tehatta, Nadia, West Bengal. View directions on Google Maps, opening hours, WhatsApp contact, and send us a direct message.",
};

interface ContactBusinessInfo {
  name: string;
  tagline: string;
  addressLine: string;
  locality: string;
  district: string;
  state: string;
  country: string;
  postalCode: string | null;
  phonePrimary: string | null;
  phoneSecondary: string | null;
  whatsappNumber: string | null;
  emailPublic: string | null;
  openingHoursSummary: string | null;
  googleMapsUrl: string | null;
  googleMapsEmbedUrl: string | null;
}

interface ContactSocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

const FALLBACK_BUSINESS: ContactBusinessInfo = {
  name: "Relax",
  tagline: "Dining, Cottages, Garden & Family Stays in Tehatta",
  addressLine: "Tehatta, Nadia, West Bengal (Exact landmark editable in CMS)",
  locality: "Tehatta",
  district: "Nadia",
  state: "West Bengal",
  country: "India",
  postalCode: null,
  phonePrimary: null,
  phoneSecondary: null,
  whatsappNumber: null,
  emailPublic: null,
  openingHoursSummary: null,
  googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
  googleMapsEmbedUrl: null,
};

function buildWhatsAppHref(rawNumber: string | null): string | null {
  if (!rawNumber) return null;
  const digits = rawNumber.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}`;
}

function formatPlatformName(platform: string): string {
  switch (platform) {
    case "GOOGLE_MAPS":
      return "Google Maps";
    case "WHATSAPP":
      return "WhatsApp";
    case "INSTAGRAM":
      return "Instagram";
    case "FACEBOOK":
      return "Facebook";
    case "YOUTUBE":
      return "YouTube";
    case "X":
      return "X";
    case "WEBSITE":
      return "Website";
    default:
      return platform;
  }
}

async function loadContactPageData(): Promise<{
  businessInfo: ContactBusinessInfo;
  socialLinks: ContactSocialLink[];
}> {
  try {
    const [business, socialLinks] = await Promise.all([
      prisma.businessInformation.findUnique({
        where: { id: "primary" },
        select: {
          name: true,
          tagline: true,
          addressLine: true,
          locality: true,
          district: true,
          state: true,
          country: true,
          postalCode: true,
          phonePrimary: true,
          phoneSecondary: true,
          whatsappNumber: true,
          emailPublic: true,
          openingHoursSummary: true,
          googleMapsUrl: true,
          googleMapsEmbedUrl: true,
        },
      }),
      prisma.socialLink.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          platform: true,
          label: true,
          url: true,
        },
      }),
    ]);

    return {
      businessInfo: business ?? FALLBACK_BUSINESS,
      socialLinks,
    };
  } catch {
    return {
      businessInfo: FALLBACK_BUSINESS,
      socialLinks: [],
    };
  }
}

export default async function ContactPage() {
  const { businessInfo, socialLinks } = await loadContactPageData();

  const safeMapsUrl =
    sanitizeSafeUrl(businessInfo.googleMapsUrl ?? "") ||
    "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal";

  const rawEmbedUrl = businessInfo.googleMapsEmbedUrl
    ? sanitizeSafeUrl(businessInfo.googleMapsEmbedUrl)
    : null;
  const safeEmbedUrl =
    rawEmbedUrl && rawEmbedUrl.startsWith("http") ? rawEmbedUrl : null;

  const whatsappHref = buildWhatsAppHref(businessInfo.whatsappNumber);

  const validSocialLinks = socialLinks
    .map((link) => ({
      ...link,
      safeUrl: sanitizeSafeUrl(link.url),
    }))
    .filter((link): link is ContactSocialLink & { safeUrl: string } =>
      Boolean(link.safeUrl)
    );

  return (
    <div className="pb-16">
      <PageHeader
        title="Contact & Location"
        description={`Reach ${businessInfo.name} in ${businessInfo.locality}, ${businessInfo.district}, ${businessInfo.state} for dining tables, family rooms, garden events, or directions.`}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-5">
            <Card elevated>
              <CardHeader>
                <CardTitle className="text-2xl">
                  Visit {businessInfo.name}
                </CardTitle>
                <CardDescription>{businessInfo.tagline}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#4A3728]">Address</p>
                    <p className="leading-relaxed text-[#2A2A2A]">
                      {businessInfo.addressLine}
                    </p>
                    <p className="text-xs text-[#5C534B]">
                      {[
                        businessInfo.locality,
                        businessInfo.district,
                        businessInfo.state,
                        businessInfo.country,
                        businessInfo.postalCode
                          ? `PIN ${businessInfo.postalCode}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#4A3728]">
                      Opening Hours
                    </p>
                    <p className="leading-relaxed text-[#2A2A2A]">
                      {businessInfo.openingHoursSummary ||
                        "Hours to be confirmed"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div className="w-full space-y-2">
                    <p className="font-semibold text-[#4A3728]">
                      Phone Numbers
                    </p>
                    {businessInfo.phonePrimary || businessInfo.phoneSecondary ? (
                      <div className="flex flex-col gap-1.5">
                        {businessInfo.phonePrimary && (
                          <a
                            href={`tel:${businessInfo.phonePrimary.replace(/\s+/g, "")}`}
                            className="inline-flex min-h-[36px] items-center font-medium text-[#4A3728] underline-offset-4 hover:text-[#A44A3F] hover:underline"
                          >
                            {businessInfo.phonePrimary}
                          </a>
                        )}
                        {businessInfo.phoneSecondary && (
                          <a
                            href={`tel:${businessInfo.phoneSecondary.replace(/\s+/g, "")}`}
                            className="inline-flex min-h-[36px] items-center font-medium text-[#4A3728] underline-offset-4 hover:text-[#A44A3F] hover:underline"
                          >
                            {businessInfo.phoneSecondary}
                          </a>
                        )}
                      </div>
                    ) : (
                      <UnconfiguredNotice label="Phone numbers to be configured in CMS" />
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div className="w-full space-y-2">
                    <p className="font-semibold text-[#4A3728]">Email</p>
                    {businessInfo.emailPublic ? (
                      <a
                        href={`mailto:${businessInfo.emailPublic}`}
                        className="inline-flex min-h-[36px] items-center font-medium text-[#4A3728] underline-offset-4 hover:text-[#A44A3F] hover:underline break-all"
                      >
                        {businessInfo.emailPublic}
                      </a>
                    ) : (
                      <UnconfiguredNotice label="Public email address to be configured in CMS" />
                    )}
                  </div>
                </div>

                <div className="border-t border-[#E6DDD0] pt-4 space-y-3">
                  <p className="font-semibold text-[#4A3728]">WhatsApp</p>
                  {whatsappHref ? (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "secondary",
                        size: "md",
                        className: "w-full sm:w-auto",
                      })}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  ) : (
                    <UnconfiguredNotice
                      label="WhatsApp number to be configured in CMS"
                      detail="Use the message form on this page to reach Relax staff directly."
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Map &amp; Directions</CardTitle>
                <CardDescription>
                  Located in {businessInfo.locality}, {businessInfo.district},{" "}
                  {businessInfo.state}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {safeEmbedUrl ? (
                  <div className="overflow-hidden rounded-md border border-[#D5C8B6] bg-[#E6DDD0]">
                    <iframe
                      title={`${businessInfo.name} location map in ${businessInfo.locality}`}
                      src={safeEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-64 w-full border-0"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="rounded-md border border-[#D5C8B6] bg-[#F5EFE6] p-5 text-sm text-[#4A3728]">
                    <p className="font-medium">
                      {businessInfo.locality}, {businessInfo.district},{" "}
                      {businessInfo.state}
                    </p>
                    <p className="mt-1 text-xs text-[#5C534B]">
                      Open our pinned area on Google Maps for turn-by-turn
                      directions to Relax.
                    </p>
                  </div>
                )}

                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: "outline",
                    size: "md",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </CardContent>
            </Card>

            {validSocialLinks.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Official Links</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm">
                    {validSocialLinks.map((link) => (
                      <li key={link.id}>
                        <a
                          href={link.safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#E6DDD0] bg-[#F5EFE6] px-3.5 py-2 text-[#4A3728] transition-colors hover:border-[#4A3728]"
                        >
                          <Globe
                            className="h-4 w-4 shrink-0 text-[#A44A3F]"
                            aria-hidden="true"
                          />
                          <span className="font-medium">{link.label}</span>
                          <span className="text-xs text-[#5C534B]">
                            ({formatPlatformName(link.platform)})
                          </span>
                          <ExternalLink
                            className="ml-auto h-3.5 w-3.5 shrink-0 text-[#5C534B]"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
}
