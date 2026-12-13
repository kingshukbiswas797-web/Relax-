import Link from "next/link";
import { Flame, Sparkles, Utensils } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SlotImage,
  buttonVariants,
  type BadgeVariant,
} from "@/components/ui";
import type { ResolvedImageSlot } from "@/lib/image-slots";
import {
  formatMenuPrice,
  type DietaryTypeValue,
  type HomepageSectionsCopy,
  type PublicMenuItem,
} from "./public-types";

export interface BiryaniSpotlightProps {
  homepageSections: HomepageSectionsCopy;
  biryaniSlot: ResolvedImageSlot;
  featuredDishes: PublicMenuItem[];
}

const DIETARY_META: Record<
  DietaryTypeValue,
  { label: string; variant: BadgeVariant }
> = {
  VEG: { label: "Vegetarian", variant: "veg" },
  NON_VEG: { label: "Non-Veg", variant: "nonVeg" },
  VEGAN: { label: "Vegan", variant: "vegan" },
  EGG: { label: "Contains Egg", variant: "egg" },
};

export function BiryaniSpotlight({
  homepageSections,
  biryaniSlot,
  featuredDishes,
}: BiryaniSpotlightProps) {
  return (
    <section
      aria-labelledby="biryani-spotlight-heading"
      className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] p-2 shadow-[0_10px_30px_rgba(74,55,40,0.06)]">
              <SlotImage
                slotKey="signature_biryani"
                src={biryaniSlot.imageUrl}
                alt={biryaniSlot.altText}
                aspectRatio="4:3"
                className="rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#A44A3F]">
              <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>House Culinary Specialty</span>
            </div>

            <h2
              id="biryani-spotlight-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
            >
              {homepageSections.biryaniSpotlightTitle}
            </h2>

            <p className="max-w-2xl text-base leading-relaxed text-[#5C534B]">
              {homepageSections.biryaniSpotlightSubtitle}
            </p>

            <p className="max-w-2xl text-sm leading-relaxed text-[#5C534B]">
              Alongside our dum biryani kitchen, explore Indian regional
              curries, clay-oven tandoor breads and kebabs, wok-tossed Chinese,
              freshly baked pizza, burgers, and chef-curated Special
              Recommendations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/menu?category=biryani"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Explore Biryani Menu
              </Link>
              <Link
                href="/menu"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                View Full Menu
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
              Featured Dishes &amp; Special Recommendations
            </h3>
            <Link
              href="/menu"
              className="text-sm font-medium text-[#A44A3F] underline-offset-4 hover:underline"
            >
              Browse all 7 menu categories
            </Link>
          </div>

          {featuredDishes.length === 0 ? (
            <EmptyState
              title="Menu highlights are being curated"
              description="Our kitchen dishes are managed in the Relax CMS and will appear here as soon as items are published."
              icon={<Utensils className="h-5 w-5" aria-hidden="true" />}
              action={
                <Link
                  href="/menu"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Open Menu Page
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDishes.map((dish) => {
                const dietary = DIETARY_META[dish.dietaryType];
                const priceDisplay = formatMenuPrice(
                  dish.price,
                  dish.priceNote,
                  dish.currency
                );

                return (
                  <Card key={dish.id} className="flex flex-col justify-between">
                    <div>
                      <CardHeader className="pb-3">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <Badge variant={dietary.variant}>{dietary.label}</Badge>
                          <Badge variant="outline">{dish.category.name}</Badge>
                          {dish.isSpecialRecommendation && (
                            <Badge variant="rust">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              <span>Chef Pick</span>
                            </Badge>
                          )}
                        </div>
                        <CardTitle>{dish.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <CardDescription>{dish.description}</CardDescription>
                        {dish.spiceLevel && (
                          <p className="text-xs text-[#4B5941]">
                            Spice profile: {dish.spiceLevel}
                          </p>
                        )}
                      </CardContent>
                    </div>
                    <div className="border-t border-[#E6DDD0] px-6 py-3.5 text-sm font-medium text-[#4A3728]">
                      {priceDisplay}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
