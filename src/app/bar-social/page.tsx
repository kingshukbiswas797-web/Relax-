import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Info, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout";
import { getBarSocialPageData } from "@/components/sections/public-data";
import { Badge, Card, CardContent, ErrorState, SlotImage } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bar & Social Space",
  description:
    "Explore the Bar & Social Space at Relax in Tehatta, West Bengal—a composed lounge atmosphere for evening conversations and social gatherings.",
  alternates: {
    canonical: "/bar-social",
  },
};

export default async function BarSocialPage() {
  const result = await getBarSocialPageData();
  const { barSocialArea, barSocialConfig, businessInfo, imageSlotOverrides } =
    result.data;

  const summaryText =
    businessInfo.barSocialSummary ||
    barSocialArea?.description ||
    barSocialConfig.overview;

  const highlights =
    barSocialArea?.highlights && barSocialArea.highlights.length > 0
      ? barSocialArea.highlights
      : barSocialConfig.highlights;

  const disclaimerText =
    businessInfo.barSocialDisclaimer || barSocialConfig.note;

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow="Lounge & Social Atmosphere"
        title={barSocialConfig.headline || "Bar & Social Space"}
        description={
          barSocialArea?.shortTagline ||
          barSocialConfig.subheading ||
          "An unhurried lounge setting in Tehatta for evening conversations and social gatherings."
        }
        action={
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            <span>Contact Hospitality Team</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load Bar & Social Space details"
            description={
              result.error ||
              "CMS configuration could not be reached right now."
            }
          />
        ) : null}

        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5">
              <SlotImage
                slotKey={barSocialArea?.slotKey || "bar_social"}
                overrides={imageSlotOverrides}
                src={barSocialArea?.imageUrl}
                alt={
                  barSocialArea?.imageAlt ||
                  "Bar and Social Space lounge at Relax, Tehatta"
                }
                aspectRatio="4:3"
                roundedClassName="rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="mocha">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {barSocialArea?.name || "Bar & Social Space"}
              </Badge>
              {barSocialArea?.isAirConditioned ? (
                <Badge variant="oat">Air Conditioned Lounge</Badge>
              ) : null}
            </div>

            <div className="space-y-3">
              <h2 className="font-serif text-3xl font-semibold text-[#4A3728] sm:text-4xl">
                Unhurried Evenings in {businessInfo.locality}
              </h2>
              <p className="text-base leading-relaxed text-[#2A2A2A]/85">
                {summaryText}
              </p>
              {barSocialArea?.description &&
              barSocialArea.description !== summaryText ? (
                <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                  {barSocialArea.description}
                </p>
              ) : null}
            </div>

            {highlights.length > 0 ? (
              <Card tone="warm">
                <CardContent className="space-y-3 p-5">
                  <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                    Space Highlights
                  </h3>
                  <ul className="space-y-2 text-sm text-[#2A2A2A]/85">
                    {highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#7B8B6F]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}

            {disclaimerText ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#4A3728]/18 bg-[#FAF6F0] p-4 text-xs leading-relaxed text-[#2A2A2A]/80">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#4A3728]"
                  aria-hidden="true"
                />
                <p>{disclaimerText}</p>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/menu"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F]"
              >
                <span>View Kitchen Starters &amp; Menu</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dining"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
              >
                <span>Explore Dining Spaces</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
