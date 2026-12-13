import type { Metadata } from "next";
import Link from "next/link";
import {
  BedDouble,
  Clock,
  MapPin,
  Trees,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import { PageHeader } from "@/components/layout";
import { loadAboutPageData } from "@/components/sections";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SlotImage,
  buttonVariants,
} from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Relax",
  description:
    "Learn about Relax in Tehatta, Nadia, West Bengal — our hospitality ethos, multi-setting dining, evening social lounge, and family AC accommodation.",
};

export default async function AboutPage() {
  const {
    businessInfo,
    imageSlots,
    homepageSections,
    diningAreaCount,
    diningAreaNames,
    hasRooms,
  } = await loadAboutPageData();

  return (
    <>
      <PageHeader
        title={`About ${businessInfo.name}`}
        description={businessInfo.tagline}
        action={
          <Link
            href="/dining#reserve-table"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Reserve a Table
          </Link>
        }
      />

      {/* Property Story & Exterior */}
      <section
        aria-labelledby="about-story-heading"
        className="border-b border-[#E6DDD0] bg-[#F5EFE6] py-12 sm:py-16 lg:py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5941]">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {businessInfo.locality}, {businessInfo.district},{" "}
                {businessInfo.state}
              </span>
            </div>

            <h2
              id="about-story-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
            >
              Warm Hospitality Rooted in Tehatta
            </h2>

            <p className="text-base leading-relaxed text-[#2A2A2A]">
              {businessInfo.storySummary}
            </p>

            <p className="text-sm leading-relaxed text-[#5C534B]">
              {homepageSections.heroSubtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/menu"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Explore the Menu
              </Link>
              <Link
                href="/contact"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                Visit &amp; Contact
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 shadow-[0_10px_30px_rgba(74,55,40,0.06)]">
              <SlotImage
                slotKey="exterior"
                src={imageSlots.exterior.imageUrl}
                alt={imageSlots.exterior.altText}
                aspectRatio="4:3"
                priority
                className="rounded-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Purpose Hospitality Pillars & Interiors */}
      <section
        aria-labelledby="about-ethos-heading"
        className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 py-12 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 shadow-[0_10px_30px_rgba(74,55,40,0.06)]">
                <SlotImage
                  slotKey="interiors"
                  src={imageSlots.interiors.imageUrl}
                  alt={imageSlots.interiors.altText}
                  aspectRatio="4:3"
                  className="rounded-lg"
                />
              </div>
            </div>

            <div className="order-1 space-y-5 lg:order-2 lg:col-span-6">
              <h2
                id="about-ethos-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
              >
                Every Space Shaped Around Unhurried Gatherings
              </h2>
              <p className="text-base leading-relaxed text-[#5C534B]">
                Instead of rushing guests through a single crowded room, Relax
                brings together distinct settings across our property—so families,
                travellers, and small groups can choose the pace and atmosphere
                that fits their visit.
              </p>

              <dl className="space-y-3 border-t border-[#E6DDD0] pt-5 text-sm">
                <div>
                  <dt className="font-medium text-[#4A3728]">Location</dt>
                  <dd className="text-[#5C534B]">{businessInfo.addressLine}</dd>
                </div>
                <div>
                  <dt className="font-medium text-[#4A3728]">Opening Hours</dt>
                  <dd className="flex items-center gap-2 text-[#5C534B]">
                    <Clock className="h-4 w-4 shrink-0 text-[#4B5941]" aria-hidden="true" />
                    <span>
                      {businessInfo.openingHoursSummary ||
                        "Hours to be confirmed in CMS"}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <UtensilsCrossed
                  className="mb-2 h-5 w-5 text-[#A44A3F]"
                  aria-hidden="true"
                />
                <CardTitle>Signature Kitchen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <CardDescription>
                  Slow-cooked dum biryani sits at the heart of our kitchen,
                  paired with Indian curries, clay-oven tandoor, Chinese, pizza,
                  and burgers.
                </CardDescription>
                <Link
                  href="/menu"
                  className="inline-block text-sm font-medium text-[#A44A3F] hover:underline underline-offset-4"
                >
                  Browse the Menu
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Trees
                  className="mb-2 h-5 w-5 text-[#4B5941]"
                  aria-hidden="true"
                />
                <CardTitle>
                  {diningAreaCount > 0
                    ? `${diningAreaCount} Distinct Dining Areas`
                    : "Multi-Setting Dining"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <CardDescription>
                  {diningAreaNames.length > 0
                    ? `Choose from ${diningAreaNames.join(", ")}.`
                    : "Air-conditioned dining halls, indoor seating, private cottages, and open-air lawn."}
                </CardDescription>
                <Link
                  href="/dining"
                  className="inline-block text-sm font-medium text-[#A44A3F] hover:underline underline-offset-4"
                >
                  View Dining Spaces
                </Link>
              </CardContent>
            </Card>

            {businessInfo.hasBarSpace && (
              <Card>
                <CardHeader>
                  <Wine
                    className="mb-2 h-5 w-5 text-[#4A3728]"
                    aria-hidden="true"
                  />
                  <CardTitle>Bar &amp; Social Lounge</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <CardDescription>
                    {businessInfo.barNote ||
                      "An inviting evening lounge and social dining space designed for relaxed conversation."}
                  </CardDescription>
                  <Link
                    href="/bar-social"
                    className="inline-block text-sm font-medium text-[#A44A3F] hover:underline underline-offset-4"
                  >
                    Visit Bar &amp; Social
                  </Link>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <BedDouble
                  className="mb-2 h-5 w-5 text-[#4A3728]"
                  aria-hidden="true"
                />
                <CardTitle>Family AC Stays</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <CardDescription>
                  {hasRooms
                    ? "Comfortable air-conditioned family accommodation in Tehatta with direct staff-confirmed stay enquiries."
                    : "Air-conditioned accommodation enquiries handled directly by the Relax team."}
                </CardDescription>
                <Link
                  href="/rooms"
                  className="inline-block text-sm font-medium text-[#A44A3F] hover:underline underline-offset-4"
                >
                  Explore AC Rooms
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
