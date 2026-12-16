import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Snowflake, Trees, Users } from "lucide-react";
import { TableReservationForm } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import { getDiningPageData } from "@/components/sections/public-data";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  SlotImage,
} from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dining Experiences",
  description:
    "Explore five distinct dining spaces at Relax in Tehatta: AC Dining 1, AC Dining 2, Indoor Dining 3, Cottage Dining, and Garden & Lawn, and send a table reservation enquiry.",
  alternates: {
    canonical: "/dining",
  },
};

const AREA_DEFAULT_SLOT: Record<string, string> = {
  AC_DINING: "ac_dining_1",
  INDOOR_DINING: "indoor_dining_3",
  COTTAGE_DINING: "cottage_dining",
  GARDEN_LAWN: "garden_lawn",
  BAR_SOCIAL: "bar_social",
};

export default async function DiningPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialAreaId = typeof sp.area === "string" ? sp.area.trim() : "";

  const result = await getDiningPageData();
  const { diningAreas, imageSlotOverrides } = result.data;

  const diningSpaces = diningAreas.filter(
    (area) => area.areaType !== "BAR_SOCIAL"
  );

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow="Five Distinct Dining Atmospheres"
        title="Dining Experiences"
        description="Choose from two climate-controlled AC dining halls, an airy indoor hall, private rustic cottages, or our open-air garden lawn in Tehatta."
        action={
          <a
            href="#reserve"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            <span>Request a Table</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        }
      />

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load dining spaces"
            description={
              result.error ||
              "Dining areas could not be loaded right now. You can still submit a table enquiry below."
            }
          />
        ) : diningSpaces.length === 0 ? (
          <EmptyState
            title="Dining spaces are being updated"
            description="Our dining hall configurations will appear here once updated in the CMS."
            actionLabel="Contact Relax"
            actionHref="/contact"
          />
        ) : (
          <section className="grid gap-8 md:grid-cols-2">
            {diningSpaces.map((area) => {
              const slotKey =
                area.slotKey ||
                AREA_DEFAULT_SLOT[area.areaType] ||
                "interiors";

              return (
                <Card
                  key={area.id}
                  tone="warm"
                  className="flex flex-col overflow-hidden"
                >
                  <SlotImage
                    slotKey={slotKey}
                    overrides={imageSlotOverrides}
                    src={area.imageUrl}
                    alt={area.imageAlt || area.name}
                    aspectRatio="4:3"
                    roundedClassName="rounded-none"
                  />
                  <CardContent className="flex flex-1 flex-col justify-between gap-5 p-6">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {area.isAirConditioned ? (
                          <Badge variant="oat">
                            <Snowflake className="h-3 w-3" aria-hidden="true" />{" "}
                            Air Conditioned
                          </Badge>
                        ) : area.areaType === "GARDEN_LAWN" ? (
                          <Badge variant="sage">
                            <Trees className="h-3 w-3" aria-hidden="true" />{" "}
                            Open-Air Garden
                          </Badge>
                        ) : area.areaType === "COTTAGE_DINING" ? (
                          <Badge variant="rust">Private Cottage</Badge>
                        ) : (
                          <Badge variant="oat">Indoor Seating</Badge>
                        )}

                        <span className="inline-flex items-center gap-1.5 text-xs text-[#2A2A2A]/75">
                          <Users className="h-3.5 w-3.5 text-[#4A3728]" aria-hidden="true" />
                          {area.capacity !== null
                            ? `Up to ${area.capacity} guests`
                            : "Seating capacity shared on enquiry"}
                        </span>
                      </div>

                      <h2 className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl">
                        {area.name}
                      </h2>

                      {area.shortTagline ? (
                        <p className="text-sm font-medium text-[#A44A3F]">
                          {area.shortTagline}
                        </p>
                      ) : null}

                      {area.description ? (
                        <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                          {area.description}
                        </p>
                      ) : null}

                      {area.highlights.length > 0 ? (
                        <ul className="grid grid-cols-1 gap-1.5 pt-1 text-xs text-[#2A2A2A]/85">
                          {area.highlights.map((item) => (
                            <li key={item} className="flex items-center gap-2">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[#7B8B6F]"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#4A3728]/10 pt-4">
                      <Link
                        href="/menu"
                        className="text-xs font-semibold text-[#4A3728] underline underline-offset-4 hover:text-[#A44A3F]"
                      >
                        Explore Menu
                      </Link>
                      {area.isReservable ? (
                        <a
                          href={`?area=${encodeURIComponent(area.id)}#reserve`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#A44A3F] px-4 py-2 text-xs font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                        >
                          <span>Enquire for {area.name}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}

        <section
          id="reserve"
          className="scroll-mt-24 rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-6 sm:p-8 lg:p-10"
        >
          <div className="mb-6 max-w-2xl space-y-2">
            <Badge variant="rust">Table Reservation Enquiry</Badge>
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
              Request a Table at Relax
            </h2>
            <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
              Let us know your preferred date, dining atmosphere, and party
              size. All enquiries enter our team queue and are confirmed
              directly by our staff.
            </p>
          </div>

          <TableReservationForm
            diningAreas={diningSpaces}
            initialDiningAreaId={initialAreaId}
          />
        </section>
      </div>
    </div>
  );
}
