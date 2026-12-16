import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, HeartHandshake, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout";
import { getAboutPageData } from "@/components/sections/public-data";
import { Badge, Card, CardContent, ErrorState, SlotImage } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Relax",
  description:
    "Learn the story and boutique hospitality philosophy behind Relax in Tehatta, Nadia, West Bengal—multi-cuisine dining, distinct indoor and garden spaces, and family AC accommodation.",
  alternates: {
    canonical: "/about",
  },
};

export default async function AboutPage() {
  const result = await getAboutPageData();
  const { businessInfo, imageSlotOverrides, diningAreasCount, categoriesCount } =
    result.data;

  const storyCopy =
    businessInfo.aboutStory?.trim() ||
    businessInfo.shortIntro?.trim() ||
    "";

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow={`${businessInfo.locality}, ${businessInfo.district} • ${businessInfo.state}`}
        title={`About ${businessInfo.businessName}`}
        description={
          businessInfo.tagline ||
          "A grounded hospitality sanctuary in Tehatta bringing together multi-cuisine dining, quiet cottages, open lawns, and family AC stays."
        }
        action={
          <Link
            href="/dining#reserve"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            <span>Plan a Visit</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Live CMS notice"
            description={
              result.error ||
              "Some hospitality settings could not be loaded right now."
            }
          />
        ) : null}

        {/* Story & Exterior Visual */}
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <Badge variant="oat">Our Story</Badge>
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728] sm:text-4xl">
              Thoughtful Hospitality Rooted in Tehatta
            </h2>
            {storyCopy ? (
              <p className="whitespace-pre-line text-base leading-relaxed text-[#2A2A2A]/85">
                {storyCopy}
              </p>
            ) : (
              <div className="rounded-xl border border-dashed border-[#4A3728]/25 bg-[#FAF6F0] p-5 text-sm leading-relaxed text-[#2A2A2A]/75">
                Detailed story copy can be updated directly by the Relax team
                in the CMS. Our property in Tehatta, Nadia welcomes guests for
                family dining, social evenings, and AC room stays.
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4">
                <p className="font-serif text-3xl font-semibold text-[#4A3728]">
                  {categoriesCount > 0 ? categoriesCount : "Multi"}
                </p>
                <p className="mt-1 text-xs text-[#2A2A2A]/75">
                  Active kitchen menu chapters
                </p>
              </div>
              <div className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4">
                <p className="font-serif text-3xl font-semibold text-[#4A3728]">
                  {diningAreasCount > 0 ? diningAreasCount : "5+"}
                </p>
                <p className="mt-1 text-xs text-[#2A2A2A]/75">
                  Distinct dining &amp; lounge spaces
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5">
              <SlotImage
                slotKey="exterior"
                overrides={imageSlotOverrides}
                aspectRatio="4:3"
                roundedClassName="rounded-xl"
              />
              <p className="mt-2.5 px-2 pb-1 text-xs text-[#2A2A2A]/75">
                Relax Exterior Grounds — {businessInfo.locality},{" "}
                {businessInfo.state}
              </p>
            </div>
          </div>
        </section>

        {/* Hospitality Philosophy + Interior Visual */}
        <section className="grid items-center gap-10 border-t border-[#4A3728]/15 pt-14 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5">
              <SlotImage
                slotKey="interiors"
                overrides={imageSlotOverrides}
                aspectRatio="4:3"
                roundedClassName="rounded-xl"
              />
              <p className="mt-2.5 px-2 pb-1 text-xs text-[#2A2A2A]/75">
                Warm Rustic Dining Interiors — Crafted for Unhurried Gatherings
              </p>
            </div>
          </div>

          <div className="order-1 space-y-6 lg:order-2 lg:col-span-6">
            <Badge variant="sage">Hospitality Philosophy</Badge>
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728] sm:text-4xl">
              Unhurried Meals, Calm Stays &amp; Honest Craft
            </h2>

            <div className="space-y-4">
              <Card tone="warm">
                <CardContent className="flex items-start gap-3.5 p-4">
                  <Sparkles
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      Signature Kitchen Discipline
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#2A2A2A]/80">
                      Every meal—from slow-sealed dum biryani to tandoor grills
                      and regional Indian classics—is prepared fresh for family
                      tables.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card tone="warm">
                <CardContent className="flex items-start gap-3.5 p-4">
                  <Compass
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#7B8B6F]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      Spaces for Every Mood
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#2A2A2A]/80">
                      Choose between cool air-conditioned dining halls, casual
                      indoor seating, private rustic cottages, open-air garden
                      lawns, or our social lounge.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card tone="warm">
                <CardContent className="flex items-start gap-3.5 p-4">
                  <HeartHandshake
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#4A3728]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      Personal Team Confirmation
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#2A2A2A]/80">
                      Table and room enquiries are personally reviewed by our
                      hospitality team so families receive clear, accurate
                      assistance.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/menu"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F]"
              >
                <span>Explore the Menu</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/rooms"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
              >
                <span>View Family AC Rooms</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
