import Link from "next/link";
import { Wine } from "lucide-react";
import { SlotImage, buttonVariants } from "@/components/ui";
import type { ResolvedImageSlot } from "@/lib/image-slots";
import type { PublicBusinessInfo } from "./public-types";

export interface BarSocialTeaserProps {
  businessInfo: PublicBusinessInfo;
  barSlot: ResolvedImageSlot;
}

export function BarSocialTeaser({
  businessInfo,
  barSlot,
}: BarSocialTeaserProps) {
  if (!businessInfo.hasBarSpace) {
    return null;
  }

  return (
    <section
      aria-labelledby="bar-social-teaser-heading"
      className="border-b border-[#D5C8B6] bg-[#36271C] py-14 text-[#FAF6F0] sm:py-18 lg:py-20"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#E6DDD0]">
            <Wine className="h-4 w-4 shrink-0 text-[#D4B483]" aria-hidden="true" />
            <span>Evening Lounge &amp; Social Space</span>
          </div>

          <h2
            id="bar-social-teaser-heading"
            className="font-serif text-3xl font-semibold tracking-tight text-[#FAF6F0] sm:text-4xl"
          >
            Unwind After Dusk at Relax
          </h2>

          <p className="max-w-xl text-base leading-relaxed text-[#E6DDD0]">
            {businessInfo.barNote ||
              "An inviting evening lounge and social dining space at Relax, Tehatta, pairing comfortable seating with full access to our kitchen and tandoor menu."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/bar-social"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Explore Bar &amp; Social Space
            </Link>
            <Link
              href="/dining#reserve-table"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#D5C8B6]/50 px-5 py-2.5 text-sm font-medium text-[#FAF6F0] transition-colors hover:border-[#FAF6F0] hover:bg-[#4A3728]"
            >
              Reserve Evening Seating
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-[#D5C8B6]/25 bg-[#4A3728] p-2 shadow-[0_14px_36px_rgba(0,0,0,0.2)]">
            <SlotImage
              slotKey="bar_social"
              src={barSlot.imageUrl}
              alt={barSlot.altText}
              aspectRatio="16:10"
              className="rounded-lg"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
