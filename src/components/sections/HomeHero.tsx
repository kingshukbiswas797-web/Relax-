import Link from "next/link";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";
import type {
  HeroContentConfig,
  ImageSlotOverridesMap,
  PublicBusinessInfo,
} from "@/components/sections/public-types";
import { SlotImage } from "@/components/ui";

export interface HomeHeroProps {
  heroContent: HeroContentConfig;
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
}

export function HomeHero({
  heroContent,
  businessInfo,
  imageSlotOverrides,
}: HomeHeroProps) {
  const locationLine = [
    businessInfo.locality,
    businessInfo.district,
    businessInfo.state,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="relative border-b border-[#4A3728]/15 bg-[#F5EFE6]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-18">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4A3728]/20 bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-medium text-[#4A3728]">
              <MapPin className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
              <span>{heroContent.eyebrow || locationLine}</span>
            </div>

            <div className="space-y-4">
              <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#4A3728] sm:text-5xl lg:text-[3.5rem]">
                {heroContent.headline}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#2A2A2A]/85 sm:text-lg">
                {heroContent.subheadline}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href={heroContent.primaryCtaHref || "/menu"}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#A44A3F] px-6 py-3 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <span>{heroContent.primaryCtaLabel || "Explore Menu"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href={heroContent.secondaryCtaHref || "/rooms"}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#4A3728]/30 bg-[#FAF6F0] px-6 py-3 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <span>
                  {heroContent.secondaryCtaLabel || "Enquire for Tables & Rooms"}
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#4A3728]/15 pt-6 sm:grid-cols-3">
              <div className="rounded-xl border border-[#4A3728]/12 bg-[#FAF6F0] px-4 py-3">
                <p className="font-serif text-lg font-semibold text-[#4A3728]">
                  Multi-Cuisine
                </p>
                <p className="mt-0.5 text-xs text-[#2A2A2A]/75">
                  Signature Biryani, Indian, Tandoor, Chinese, Pizza &amp; Burgers
                </p>
              </div>
              <div className="rounded-xl border border-[#4A3728]/12 bg-[#FAF6F0] px-4 py-3">
                <p className="font-serif text-lg font-semibold text-[#4A3728]">
                  5 Dining Spaces
                </p>
                <p className="mt-0.5 text-xs text-[#2A2A2A]/75">
                  AC Halls, Indoor Dining, Private Cottages &amp; Garden Lawn
                </p>
              </div>
              <div className="rounded-xl border border-[#4A3728]/12 bg-[#FAF6F0] px-4 py-3">
                <p className="font-serif text-lg font-semibold text-[#4A3728]">
                  Lounge &amp; AC Stays
                </p>
                <p className="mt-0.5 text-xs text-[#2A2A2A]/75">
                  Bar &amp; Social Space plus peaceful Family AC Rooms
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5 sm:p-3.5">
              <SlotImage
                slotKey="hero"
                overrides={imageSlotOverrides}
                aspectRatio="4:3"
                priority
                roundedClassName="rounded-xl"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1.5 pb-1 text-xs text-[#2A2A2A]/75">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#4A3728]">
                  <Sparkles className="h-3.5 w-3.5 text-[#7B8B6F]" aria-hidden="true" />
                  <span>{businessInfo.businessName} Hospitality</span>
                </span>
                <span>{locationLine}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
