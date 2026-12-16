import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import type { PublicPromotion } from "@/components/sections/public-types";
import { Badge, Card, CardContent } from "@/components/ui";

export interface PromotionsStripProps {
  promotions: PublicPromotion[];
  visible?: boolean;
}

export function PromotionsStrip({
  promotions,
  visible = true,
}: PromotionsStripProps) {
  if (!visible || promotions.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Seasonal offerings and hospitality updates"
      className="border-b border-[#4A3728]/15 bg-[#4A3728] py-10 text-[#F5EFE6]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#F5EFE6]/75">
              Seasonal &amp; Property Highlights
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#F5EFE6] sm:text-3xl">
              Current Offerings at Relax
            </h2>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5EFE6]/85 underline underline-offset-4 hover:text-[#F5EFE6]"
          >
            <span>Ask our team about current offers</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {promotions.map((promo) => {
            const targetHref =
              promo.promoType === "ACCOMMODATION"
                ? "/rooms#enquire"
                : "/dining#reserve";

            return (
              <Card
                key={promo.id}
                tone="warm"
                className="border-[#F5EFE6]/15 bg-[#FAF6F0] text-[#2A2A2A]"
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {promo.badgeText ? (
                        <Badge variant="rust">{promo.badgeText}</Badge>
                      ) : (
                        <Badge variant="sage">{promo.promoType}</Badge>
                      )}
                      {promo.discountLabel ? (
                        <Badge variant="oat">{promo.discountLabel}</Badge>
                      ) : null}
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      {promo.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                      {promo.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4A3728]/10 pt-3">
                    {promo.promoCode ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EDE4D7] px-2.5 py-1 text-xs font-semibold text-[#4A3728]">
                        <Tag className="h-3 w-3 text-[#A44A3F]" aria-hidden="true" />
                        {promo.promoCode}
                      </span>
                    ) : (
                      <span className="text-xs text-[#2A2A2A]/65">
                        Available at Relax, Tehatta
                      </span>
                    )}

                    <Link
                      href={targetHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#A44A3F] hover:underline"
                    >
                      <span>Enquire</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
