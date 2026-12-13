import Link from "next/link";
import { MapPin, UtensilsCrossed, BedDouble, Trees } from "lucide-react";
import { SlotImage, buttonVariants } from "@/components/ui";
import type { ResolvedImageSlot } from "@/lib/image-slots";
import type { HomepageSectionsCopy, PublicBusinessInfo } from "./public-types";

export interface HomeHeroProps {
  businessInfo: PublicBusinessInfo;
  homepageSections: HomepageSectionsCopy;
  heroSlot: ResolvedImageSlot;
}

export function HomeHero({
  businessInfo,
  homepageSections,
  heroSlot,
}: HomeHeroProps) {
  return (
    <section className="border-b border-[#E6DDD0] bg-[#F5EFE6]">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D5C8B6] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-medium text-[#4B5941]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {businessInfo.locality}, {businessInfo.district},{" "}
              {businessInfo.state}
            </span>
          </div>

          <div className="space-y-4">
            <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#4A3728] sm:text-5xl lg:text-[3.35rem]">
              {homepageSections.heroTitle}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#5C534B] sm:text-lg">
              {homepageSections.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/menu"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Explore the Menu
            </Link>
            <Link
              href="/dining#reserve-table"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Reserve a Table
            </Link>
            <Link
              href="/rooms"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              View AC Stays
            </Link>
          </div>

          <dl className="grid grid-cols-1 gap-3 border-t border-[#E6DDD0] pt-6 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <UtensilsCrossed
                className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]"
                aria-hidden="true"
              />
              <div>
                <dt className="text-sm font-medium text-[#4A3728]">
                  Signature Kitchen
                </dt>
                <dd className="text-xs text-[#5C534B]">
                  Dum Biryani, Tandoor &amp; multi-cuisine
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Trees
                className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5941]"
                aria-hidden="true"
              />
              <div>
                <dt className="text-sm font-medium text-[#4A3728]">
                  Five Dining Spaces
                </dt>
                <dd className="text-xs text-[#5C534B]">
                  AC halls, cottages &amp; open lawn
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <BedDouble
                className="mt-0.5 h-4 w-4 shrink-0 text-[#4A3728]"
                aria-hidden="true"
              />
              <div>
                <dt className="text-sm font-medium text-[#4A3728]">
                  Family AC Rooms
                </dt>
                <dd className="text-xs text-[#5C534B]">
                  Direct stay enquiries in Tehatta
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 shadow-[0_14px_40px_rgba(74,55,40,0.08)]">
            <SlotImage
              slotKey="hero"
              src={heroSlot.imageUrl}
              alt={heroSlot.altText}
              aspectRatio="16:9"
              priority
              className="rounded-lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1 text-xs text-[#5C534B]">
              <span className="font-medium text-[#4A3728]">
                {businessInfo.name} — {businessInfo.locality}
              </span>
              <span>
                {businessInfo.openingHoursSummary ||
                  "Dining, Lounge & Family Stay Enquiries"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
