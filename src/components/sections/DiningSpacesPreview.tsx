import Link from "next/link";
import { Snowflake, Trees, Users } from "lucide-react";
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
} from "@/components/ui";
import type { ImageSlotKey, ResolvedImageSlot } from "@/lib/image-slots";
import {
  resolveDiningSlotKey,
  type HomepageSectionsCopy,
  type PublicDiningArea,
} from "./public-types";

export interface DiningSpacesPreviewProps {
  homepageSections: HomepageSectionsCopy;
  diningAreas: PublicDiningArea[];
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
}

export function DiningSpacesPreview({
  homepageSections,
  diningAreas,
  imageSlots,
}: DiningSpacesPreviewProps) {
  return (
    <section
      aria-labelledby="dining-spaces-heading"
      className="border-b border-[#E6DDD0] bg-[#F5EFE6] py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <h2
              id="dining-spaces-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
            >
              {homepageSections.diningSectionTitle}
            </h2>
            <p className="text-base leading-relaxed text-[#5C534B]">
              {homepageSections.diningSectionSubtitle}
            </p>
          </div>
          <Link
            href="/dining#reserve-table"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Reserve a Table
          </Link>
        </div>

        {diningAreas.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Dining spaces will appear here"
              description="Relax offers AC dining halls, indoor seating, rustic cottages, and an open garden lawn."
              icon={<Trees className="h-5 w-5" aria-hidden="true" />}
              action={
                <Link
                  href="/dining"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Explore Dining Page
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {diningAreas.map((area, index) => {
              const slotKey = resolveDiningSlotKey(area);
              const slot = imageSlots[slotKey];
              const imageSrc =
                area.imageUrl && area.imageUrl.trim()
                  ? area.imageUrl.trim()
                  : slot.imageUrl;
              const isWideCard = diningAreas.length === 5 && index >= 3;

              return (
                <Card
                  key={area.id}
                  className={[
                    "flex flex-col overflow-hidden",
                    isWideCard && index === 3 ? "lg:col-span-1" : "",
                    isWideCard && index === 4 ? "sm:col-span-2 lg:col-span-2" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <SlotImage
                    slotKey={slotKey}
                    src={imageSrc}
                    alt={`${area.name} — ${slot.altText}`}
                    aspectRatio={slotKey === "garden_lawn" ? "16:10" : "4:3"}
                  />
                  <CardHeader className="pb-3">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      {area.isAc ? (
                        <Badge variant="sage">
                          <Snowflake className="h-3 w-3" aria-hidden="true" />
                          <span>Air-Conditioned</span>
                        </Badge>
                      ) : (
                        <Badge variant="default">
                          {area.areaType === "GARDEN_LAWN"
                            ? "Open-Air Lawn"
                            : area.areaType === "COTTAGE_DINING"
                              ? "Private Cottages"
                              : "Indoor Dining"}
                        </Badge>
                      )}
                      {area.capacity !== null && (
                        <Badge variant="outline">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          <span>Up to {area.capacity} guests</span>
                        </Badge>
                      )}
                    </div>
                    <CardTitle>{area.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-4">
                    <CardDescription>{area.description}</CardDescription>
                    <div className="space-y-3">
                      {area.features.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5">
                          {area.features.slice(0, 3).map((feature) => (
                            <li
                              key={feature}
                              className="rounded-md bg-[#E6DDD0]/70 px-2.5 py-1 text-xs font-medium text-[#4A3728]"
                            >
                              {feature}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="text-xs text-[#5C534B]">
                        {area.capacity !== null
                          ? `Configured seating capacity: ${area.capacity} guests`
                          : area.seatingNotes || "Seating confirmed on enquiry"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
