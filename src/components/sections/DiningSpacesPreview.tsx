import Link from "next/link";
import { ArrowRight, Snowflake, Trees, Users } from "lucide-react";
import type {
  ImageSlotOverridesMap,
  PublicDiningArea,
} from "@/components/sections/public-types";
import { Badge, Card, CardContent, SlotImage } from "@/components/ui";

export interface DiningSpacesPreviewProps {
  title: string;
  subtitle: string;
  diningAreas: PublicDiningArea[];
  imageSlotOverrides: ImageSlotOverridesMap;
}

const DEFAULT_SPACE_SLOT: Record<string, string> = {
  AC_DINING: "ac_dining_1",
  INDOOR_DINING: "indoor_dining_3",
  COTTAGE_DINING: "cottage_dining",
  GARDEN_LAWN: "garden_lawn",
  BAR_SOCIAL: "bar_social",
};

export function DiningSpacesPreview({
  title,
  subtitle,
  diningAreas,
  imageSlotOverrides,
}: DiningSpacesPreviewProps) {
  const diningExperiences = diningAreas.filter(
    (area) => area.areaType !== "BAR_SOCIAL"
  );
  const gardenArea = diningExperiences.find(
    (area) => area.areaType === "GARDEN_LAWN"
  );

  return (
    <section className="border-b border-[#4A3728]/15 bg-[#F5EFE6] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <Badge variant="sage">Dining Atmospheres</Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                {title}
              </h2>
              <p className="text-base leading-relaxed text-[#2A2A2A]/85">
                {subtitle}
              </p>
            </div>
            <Link
              href="/dining"
              className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-lg border border-[#4A3728]/30 bg-[#FAF6F0] px-4 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8 md:self-auto"
            >
              <span>Explore All Dining Spaces</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {diningExperiences.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {diningExperiences.map((area) => {
                const slotKey =
                  area.slotKey ||
                  DEFAULT_SPACE_SLOT[area.areaType] ||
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
                    <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {area.isAirConditioned ? (
                            <Badge variant="oat">
                              <Snowflake className="h-3 w-3" aria-hidden="true" />{" "}
                              Air Conditioned
                            </Badge>
                          ) : area.areaType === "GARDEN_LAWN" ? (
                            <Badge variant="sage">Open-Air Garden</Badge>
                          ) : area.areaType === "COTTAGE_DINING" ? (
                            <Badge variant="rust">Private Cottages</Badge>
                          ) : (
                            <Badge variant="oat">Indoor Dining</Badge>
                          )}

                          {area.capacity !== null ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[#2A2A2A]/70">
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                              Up to {area.capacity} guests
                            </span>
                          ) : null}
                        </div>

                        <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
                          {area.name}
                        </h3>
                        {area.shortTagline ? (
                          <p className="text-xs font-medium text-[#A44A3F]">
                            {area.shortTagline}
                          </p>
                        ) : null}
                        {area.description ? (
                          <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                            {area.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="border-t border-[#4A3728]/10 pt-3">
                        <Link
                          href={`/dining?area=${encodeURIComponent(area.id)}#reserve`}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A44A3F] hover:underline"
                        >
                          <span>Request a table here</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-6 text-sm text-[#2A2A2A]/80">
              Dining spaces will appear here once configured in the Relax CMS.
            </div>
          )}
        </div>

        {/* Dedicated Garden & Outdoor Experience Highlight */}
        <div className="overflow-hidden rounded-2xl border border-[#4A3728]/18 bg-[#FAF6F0]">
          <div className="grid items-center lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SlotImage
                slotKey={gardenArea?.slotKey || "garden_lawn"}
                overrides={imageSlotOverrides}
                src={gardenArea?.imageUrl}
                alt={
                  gardenArea?.imageAlt ||
                  "Open-air garden and lawn dining space at Relax, Tehatta"
                }
                aspectRatio="16:9"
                roundedClassName="rounded-none"
              />
            </div>
            <div className="space-y-4 p-6 sm:p-8 lg:col-span-6 lg:p-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#7B8B6F]/18 px-3 py-1 text-xs font-medium text-[#2A2A2A]">
                <Trees className="h-3.5 w-3.5 text-[#4A3728]" aria-hidden="true" />
                <span>Outdoor Lawn &amp; Evening Air</span>
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#4A3728]">
                {gardenArea?.name || "Garden & Lawn Experience"}
              </h3>
              <p className="text-sm leading-relaxed text-[#2A2A2A]/85 sm:text-base">
                {gardenArea?.description ||
                  "Set away from the road with landscaped greenery and fresh evening air, our open-air lawn welcomes unhurried family dinners and seasonal celebrations in Tehatta."}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/dining#reserve"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                >
                  <span>Enquire for Lawn Seating</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/gallery?category=GARDEN_LAWN"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
                >
                  <span>See Garden Photos</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
