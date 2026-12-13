import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock, MapPin, Sparkles, Utensils, Wine } from "lucide-react";
import { PageHeader } from "@/components/layout";
import { loadBarSocialPageData } from "@/components/sections";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SlotImage,
  UnconfiguredNotice,
  buttonVariants,
} from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bar & Social Space",
  description:
    "Discover the evening lounge and social dining space at Relax in Tehatta, Nadia — comfortable seating, warm atmosphere, and full kitchen dining access.",
};

export default async function BarSocialPage() {
  const { businessInfo, imageSlots, barSocialContent } =
    await loadBarSocialPageData();

  const barSlot = imageSlots.bar_social;

  return (
    <>
      <PageHeader
        title="Bar & Social Space"
        description={barSocialContent.headline}
        action={
          <Link
            href="/dining#reserve-table"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Reserve Evening Seating
          </Link>
        }
      />

      {/* Evening Lounge Showcase */}
      <section
        aria-labelledby="bar-social-overview-heading"
        className="border-b border-[#E6DDD0] bg-[#36271C] py-12 text-[#FAF6F0] sm:py-16 lg:py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[#D5C8B6]/25 bg-[#4A3728] p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.25)]">
              <SlotImage
                slotKey="bar_social"
                src={barSlot.imageUrl}
                alt={barSlot.altText}
                aspectRatio="16:10"
                priority
                className="rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#D4B483]">
              <Wine className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {businessInfo.name}, {businessInfo.locality}
              </span>
            </div>

            <h2
              id="bar-social-overview-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#FAF6F0] sm:text-4xl"
            >
              {barSocialContent.headline}
            </h2>

            <p className="text-base leading-relaxed text-[#E6DDD0]">
              {barSocialContent.description}
            </p>

            {businessInfo.barNote && (
              <p className="rounded-lg border border-[#D5C8B6]/20 bg-[#4A3728]/70 p-4 text-sm leading-relaxed text-[#E6DDD0]">
                {businessInfo.barNote}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/dining#reserve-table"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Reserve a Table
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D5C8B6]/50 px-5 py-2.5 text-sm font-medium text-[#FAF6F0] transition-colors hover:border-[#FAF6F0] hover:bg-[#4A3728]"
              >
                Contact &amp; Enquiries
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Atmosphere Highlights & Seating */}
      <section
        aria-labelledby="bar-social-highlights-heading"
        className="border-b border-[#E6DDD0] bg-[#F5EFE6] py-12 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <h2
              id="bar-social-highlights-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
            >
              Lounge Atmosphere &amp; Hospitality
            </h2>
            <p className="text-base leading-relaxed text-[#5C534B]">
              Crafted as a calm social space where guests can settle in for
              evening conversation and enjoy dishes directly from our kitchen.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {barSocialContent.highlights.map((highlight, idx) => {
              const Icon =
                idx === 0 ? Sparkles : idx === 1 ? Wine : Utensils;

              return (
                <Card key={highlight}>
                  <CardHeader>
                    <Icon
                      className="mb-2 h-5 w-5 text-[#A44A3F]"
                      aria-hidden="true"
                    />
                    <CardTitle>{highlight}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>
                      Designed for unhurried gatherings in Tehatta with
                      attentive table service from the Relax team.
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <Card elevated className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Timings, Offerings &amp; Enquiries</CardTitle>
                <CardDescription>
                  Updated directly by Relax staff through the property CMS.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 text-sm text-[#2A2A2A]">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5941]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-[#4A3728]">
                      Operating Hours
                    </p>
                    <p className="text-[#5C534B]">
                      {businessInfo.openingHoursSummary ||
                        "Hours to be confirmed in CMS"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm text-[#2A2A2A]">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-[#4A3728]">Location</p>
                    <p className="text-[#5C534B]">{businessInfo.addressLine}</p>
                  </div>
                </div>

                <UnconfiguredNotice
                  label="Lounge Offerings & Seating Notes"
                  detail={barSocialContent.timingsNote}
                />
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between bg-[#FAF6F0] lg:col-span-5">
              <CardHeader>
                <CardTitle>Plan Your Evening Visit</CardTitle>
                <CardDescription>
                  Prefer dining in our AC halls, private cottages, or garden
                  lawn alongside your evening visit? Send a table reservation
                  enquiry or reach out directly.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-[#2A2A2A]">
                  <li className="flex items-center gap-2">
                    <Check
                      className="h-4 w-4 shrink-0 text-[#4B5941]"
                      aria-hidden="true"
                    />
                    <span>Full restaurant &amp; tandoor kitchen access</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className="h-4 w-4 shrink-0 text-[#4B5941]"
                      aria-hidden="true"
                    />
                    <span>Staff-confirmed seating reservations</span>
                  </li>
                </ul>
                <div className="flex flex-col gap-2.5 pt-2">
                  <Link
                    href="/dining#reserve-table"
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                      className: "w-full",
                    })}
                  >
                    Reserve a Table
                  </Link>
                  <Link
                    href="/contact"
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                      className: "w-full",
                    })}
                  >
                    Contact Relax
                  </Link>
                  <Link
                    href="/menu"
                    className={buttonVariants({
                      variant: "ghost",
                      size: "md",
                      className: "w-full",
                    })}
                  >
                    Browse Kitchen Menu
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
