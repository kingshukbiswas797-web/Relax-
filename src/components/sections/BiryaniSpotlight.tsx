import Link from "next/link";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { DIETARY_LABELS, formatPaiseToInr } from "@/components/forms/form-utils";
import type {
  ImageSlotOverridesMap,
  PublicMenuItem,
} from "@/components/sections/public-types";
import { Badge, Card, CardContent, SlotImage } from "@/components/ui";

export interface BiryaniSpotlightProps {
  title: string;
  subtitle: string;
  items: PublicMenuItem[];
  imageSlotOverrides: ImageSlotOverridesMap;
}

export function BiryaniSpotlight({
  title,
  subtitle,
  items,
  imageSlotOverrides,
}: BiryaniSpotlightProps) {
  return (
    <section className="border-b border-[#4A3728]/15 bg-[#EDE4D7]/45 py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-2.5">
              <SlotImage
                slotKey="signature_biryani"
                overrides={imageSlotOverrides}
                aspectRatio="4:3"
                roundedClassName="rounded-xl"
              />
              <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-[#4A3728]/80">
                <span className="font-medium">Relax Kitchen Craft</span>
                <span>Slow Dum Preparation</span>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-3">
              <Badge variant="rust">House Signature</Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                {title}
              </h2>
              <p className="max-w-2xl text-base leading-relaxed text-[#2A2A2A]/85">
                {subtitle}
              </p>
            </div>

            {items.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((item) => {
                  const dietary = DIETARY_LABELS[item.dietaryType];
                  const priceLabel =
                    item.priceDisplayLabel ||
                    formatPaiseToInr(
                      item.priceInPaise,
                      "Price available on request"
                    );

                  return (
                    <Card key={item.id} tone="warm" className="flex flex-col justify-between">
                      <CardContent className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={dietary.badgeVariant}>
                            {dietary.label}
                          </Badge>
                          {item.isRecommended ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A44A3F]">
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              Recommended
                            </span>
                          ) : null}
                        </div>

                        <div>
                          <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                            {item.name}
                          </h3>
                          {item.description ? (
                            <p className="mt-1.5 text-sm leading-relaxed text-[#2A2A2A]/80">
                              {item.description}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4A3728]/10 pt-3 text-xs">
                          <span className="font-medium text-[#4A3728]">
                            {priceLabel}
                          </span>
                          {item.spiceLevel !== null && item.spiceLevel > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[#2A2A2A]/70">
                              <Flame className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                              Spice {item.spiceLevel}/5
                            </span>
                          ) : null}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-6 text-sm text-[#2A2A2A]/80">
                Signature biryani selections are managed from the Relax kitchen
                menu CMS. Visit the full menu page or speak with our dining team
                for today&apos;s fresh dum batches.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/menu?category=biryani"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F]"
              >
                <span>View Biryani &amp; Full Menu</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dining#reserve"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
              >
                <span>Enquire for Table</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
