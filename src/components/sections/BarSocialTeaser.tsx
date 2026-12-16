import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type {
  BarSocialConfig,
  ImageSlotOverridesMap,
  PublicBusinessInfo,
} from "@/components/sections/public-types";
import { Badge, SlotImage } from "@/components/ui";

export interface BarSocialTeaserProps {
  barSocialConfig: BarSocialConfig;
  businessInfo: PublicBusinessInfo;
  imageSlotOverrides: ImageSlotOverridesMap;
}

export function BarSocialTeaser({
  barSocialConfig,
  businessInfo,
  imageSlotOverrides,
}: BarSocialTeaserProps) {
  return (
    <section className="border-b border-[#4A3728]/15 bg-[#F5EFE6] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-6">
            <Badge variant="mocha">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Lounge &amp; Social Space
            </Badge>

            <div className="space-y-3">
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                {barSocialConfig.headline}
              </h2>
              <p className="text-base font-medium text-[#A44A3F]">
                {barSocialConfig.subheading}
              </p>
              <p className="max-w-xl text-sm leading-relaxed text-[#2A2A2A]/85 sm:text-base">
                {businessInfo.barSocialSummary || barSocialConfig.overview}
              </p>
            </div>

            {barSocialConfig.highlights.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#2A2A2A]/85">
                {barSocialConfig.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#7B8B6F]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            {businessInfo.barSocialDisclaimer || barSocialConfig.note ? (
              <p className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] px-4 py-3 text-xs leading-relaxed text-[#2A2A2A]/75">
                {businessInfo.barSocialDisclaimer || barSocialConfig.note}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/bar-social"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F]"
              >
                <span>Explore Bar &amp; Social Space</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
              >
                <span>Enquire with Our Team</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5">
              <SlotImage
                slotKey="bar_social"
                overrides={imageSlotOverrides}
                aspectRatio="4:3"
                roundedClassName="rounded-xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
