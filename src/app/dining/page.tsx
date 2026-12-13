import type { Metadata } from "next";
import Link from "next/link";
import { AirVent, Check, Trees, Users, Utensils } from "lucide-react";
import { SelectDiningSpaceButton, TableReservationForm } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SlotImage,
  buttonVariants,
} from "@/components/ui";
import { prisma } from "@/lib/db";
import {
  isValidImageSlotKey,
  resolveImageSlots,
  type ImageSlotKey,
} from "@/lib/image-slots";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dining Experiences & Table Reservations",
  description:
    "Explore five distinct dining spaces at Relax in Tehatta, Nadia: AC Dining 1 & 2, Indoor Dining 3, private Cottage Dining, and open-air Garden & Lawn.",
};

interface DiningAreaView {
  id: string;
  name: string;
  slug: string;
  areaType: string;
  description: string;
  capacity: number | null;
  seatingNotes: string | null;
  features: string[];
  imageUrl: string | null;
  imageSlotKey: string | null;
  isAc: boolean;
}

const FALLBACK_DINING_AREAS: DiningAreaView[] = [
  {
    id: "fallback-ac-dining-1",
    name: "AC Dining 1",
    slug: "ac-dining-1",
    areaType: "AC_DINING",
    description:
      "Our primary climate-controlled family dining hall designed with warm timber tones and comfortable seating for everyday meals and weekend gatherings.",
    capacity: null,
    seatingNotes: "Seating capacity can be configured in the CMS.",
    features: ["Air-Conditioned", "Family Seating", "Full Table Service"],
    imageUrl: "/placeholders/ac_dining.svg",
    imageSlotKey: "ac_dining",
    isAc: true,
  },
  {
    id: "fallback-ac-dining-2",
    name: "AC Dining 2",
    slug: "ac-dining-2",
    areaType: "AC_DINING",
    description:
      "A dedicated secondary air-conditioned hall ideal for extended family dinners, quiet lunches, and small group celebrations.",
    capacity: null,
    seatingNotes: "Seating capacity can be configured in the CMS.",
    features: ["Air-Conditioned", "Group Friendly", "Quiet Ambience"],
    imageUrl: "/placeholders/ac_dining.svg",
    imageSlotKey: "ac_dining",
    isAc: true,
  },
  {
    id: "fallback-indoor-dining-3",
    name: "Indoor Dining 3",
    slug: "indoor-dining-3",
    areaType: "INDOOR_DINING",
    description:
      "An airy, well-ventilated indoor dining space blending rustic brickwork and warm lighting for relaxed casual dining.",
    capacity: null,
    seatingNotes: "Seating capacity can be configured in the CMS.",
    features: ["Indoor Covered", "Breezy Layout", "Casual Dining"],
    imageUrl: "/placeholders/interiors.svg",
    imageSlotKey: "interiors",
    isAc: false,
  },
  {
    id: "fallback-cottage-dining",
    name: "Cottage Dining",
    slug: "cottage-dining",
    areaType: "COTTAGE_DINING",
    description:
      "Private rustic-style cottages nestled on the grounds, offering an intimate and unhurried dining setting for families and small groups.",
    capacity: null,
    seatingNotes: "Cottage seating count can be configured in the CMS.",
    features: ["Semi-Private Cottages", "Rustic Charm", "Unhurried Setting"],
    imageUrl: "/placeholders/cottage_dining.svg",
    imageSlotKey: "cottage_dining",
    isAc: false,
  },
  {
    id: "fallback-garden-lawn",
    name: "Garden and Lawn",
    slug: "garden-and-lawn",
    areaType: "GARDEN_LAWN",
    description:
      "Open-air manicured lawn and garden seating surrounded by greenery—suited for evening dining under the sky and seasonal family get-togethers.",
    capacity: null,
    seatingNotes: "Outdoor lawn setup varies with season and weather.",
    features: ["Open-Air Lawn", "Evening Lighting", "Green Surroundings"],
    imageUrl: "/placeholders/garden_lawn.svg",
    imageSlotKey: "garden_lawn",
    isAc: false,
  },
];

function formatAreaTypeLabel(areaType: string): string {
  switch (areaType) {
    case "AC_DINING":
      return "AC Dining Hall";
    case "INDOOR_DINING":
      return "Indoor Dining";
    case "COTTAGE_DINING":
      return "Cottage Seating";
    case "GARDEN_LAWN":
      return "Open-Air Garden & Lawn";
    default:
      return "Dining Space";
  }
}

function resolveAreaSlotKey(area: DiningAreaView): ImageSlotKey {
  if (area.imageSlotKey && isValidImageSlotKey(area.imageSlotKey)) {
    return area.imageSlotKey;
  }
  switch (area.areaType) {
    case "AC_DINING":
      return "ac_dining";
    case "COTTAGE_DINING":
      return "cottage_dining";
    case "GARDEN_LAWN":
      return "garden_lawn";
    default:
      return "interiors";
  }
}

async function loadDiningPageData() {
  try {
    const [areas, slotsSetting] = await Promise.all([
      prisma.diningArea.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          areaType: true,
          description: true,
          capacity: true,
          seatingNotes: true,
          features: true,
          imageUrl: true,
          imageSlotKey: true,
          isAc: true,
        },
      }),
      prisma.websiteSetting.findUnique({
        where: { key: "images.slots" },
        select: { valueJson: true },
      }),
    ]);

    return {
      areas: areas.length > 0 ? areas : FALLBACK_DINING_AREAS,
      imageSlots: resolveImageSlots(slotsSetting?.valueJson),
      hasRealIds: areas.length > 0,
    };
  } catch {
    return {
      areas: FALLBACK_DINING_AREAS,
      imageSlots: resolveImageSlots(null),
      hasRealIds: false,
    };
  }
}

export default async function DiningPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const params = await searchParams;
  const { areas, imageSlots, hasRealIds } = await loadDiningPageData();

  const formAreaOptions = hasRealIds
    ? areas.map((a) => ({
        id: a.id,
        name: a.name,
        slug: a.slug,
        isAc: a.isAc,
        capacity: a.capacity,
      }))
    : [];

  const initialDiningAreaId =
    params?.area && formAreaOptions.some((a) => a.id === params.area)
      ? params.area
      : null;

  return (
    <div className="pb-16">
      <PageHeader
        title="Dining Experiences"
        description="Choose the setting that suits your gathering in Tehatta—from two climate-controlled AC dining halls and an airy indoor room to semi-private cottages and our open-air garden lawn."
        action={
          <div className="flex flex-wrap gap-3">
            <a
              href="#reserve-table"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Reserve a Table
            </a>
            <Link
              href="/menu"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Explore the Menu
            </Link>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
              Five Spaces, One Kitchen
            </h2>
            <p className="text-sm leading-relaxed text-[#5C534B] sm:text-base">
              Every seating zone is served directly from the Relax kitchen—featuring our
              signature dum biryani, tandoor dishes, Indian curries, and family platters.
            </p>
          </div>
          <p className="text-xs font-medium text-[#5C534B]">
            {areas.length} active dining zones
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {areas.map((area, index) => {
            const slotKey = resolveAreaSlotKey(area);
            const slot = imageSlots[slotKey];
            const imageSrc =
              area.imageUrl && !area.imageUrl.startsWith("/placeholders/")
                ? area.imageUrl
                : slot?.imageUrl || area.imageUrl || undefined;
            const isFullSpan = areas.length % 2 === 1 && index === areas.length - 1;

            return (
              <Card
                key={area.id}
                elevated
                className={`flex flex-col overflow-hidden ${
                  isFullSpan ? "lg:col-span-2 lg:grid lg:grid-cols-12" : ""
                }`}
              >
                <div className={isFullSpan ? "lg:col-span-6" : ""}>
                  <SlotImage
                    slotKey={slotKey}
                    src={imageSrc}
                    alt={`${area.name} at Relax, Tehatta`}
                    aspectRatio={slotKey === "garden_lawn" ? "16:10" : "4:3"}
                    className="h-full"
                  />
                </div>

                <div
                  className={`flex flex-1 flex-col justify-between ${
                    isFullSpan ? "lg:col-span-6" : ""
                  }`}
                >
                  <div>
                    <CardHeader>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        {area.isAc ? (
                          <Badge variant="sage">
                            <AirVent className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Air-Conditioned</span>
                          </Badge>
                        ) : area.areaType === "GARDEN_LAWN" ? (
                          <Badge variant="sage">
                            <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open-Air Lawn</span>
                          </Badge>
                        ) : (
                          <Badge variant="default">
                            <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{formatAreaTypeLabel(area.areaType)}</span>
                          </Badge>
                        )}
                        <Badge variant="outline">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {area.capacity !== null
                              ? `Up to ${area.capacity} guests`
                              : "Capacity confirmed on enquiry"}
                          </span>
                        </Badge>
                      </div>
                      <CardTitle className="text-2xl">{area.name}</CardTitle>
                      <CardDescription>{area.description}</CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {area.features.length > 0 && (
                        <ul className="grid grid-cols-1 gap-2 text-sm text-[#4A3728] sm:grid-cols-2">
                          {area.features.map((feat) => (
                            <li key={feat} className="flex items-center gap-2">
                              <Check
                                className="h-4 w-4 shrink-0 text-[#4B5941]"
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {area.seatingNotes && (
                        <p className="rounded-md border border-[#E6DDD0] bg-[#F5EFE6] px-3.5 py-2.5 text-xs leading-relaxed text-[#5C534B]">
                          {area.seatingNotes}
                        </p>
                      )}
                    </CardContent>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-[#E6DDD0] px-6 py-4">
                    <span className="text-xs text-[#5C534B]">
                      {area.isAc
                        ? "Climate-controlled seating"
                        : "Advance enquiry recommended for groups"}
                    </span>
                    {hasRealIds ? (
                      <SelectDiningSpaceButton
                        diningAreaId={area.id}
                        diningAreaName={area.name}
                      />
                    ) : (
                      <a
                        href="#reserve-table"
                        className={buttonVariants({ variant: "outline", size: "md" })}
                      >
                        Enquire for This Space
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section
        id="reserve-table"
        className="border-t border-[#E6DDD0] bg-[#FAF6F0]/60 py-14 scroll-mt-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <TableReservationForm
            diningAreas={formAreaOptions}
            initialDiningAreaId={initialDiningAreaId}
          />
        </div>
      </section>
    </div>
  );
}
