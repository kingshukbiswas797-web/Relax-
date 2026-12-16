import type { Metadata } from "next";
import Link from "next/link";
import type { GalleryCategory } from "@prisma/client";
import { ArrowRight } from "lucide-react";
import { GALLERY_CATEGORIES_ORDERED } from "@/components/forms/form-utils";
import { GalleryBrowser } from "@/components/gallery";
import { PageHeader } from "@/components/layout";
import { getGalleryPageData } from "@/components/sections/public-data";
import { ErrorState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Browse photography across 9 curated categories at Relax in Tehatta: Exterior, Interiors, AC Dining, Cottage Dining, Garden & Lawn, Signature Dishes, Guest Rooms, Bar & Social, and Events.",
  alternates: {
    canonical: "/gallery",
  },
};

const VALID_CATEGORIES = new Set<GalleryCategory>(GALLERY_CATEGORIES_ORDERED);

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawCategory =
    typeof sp.category === "string" ? sp.category.trim() : "";
  const rawPage = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) : 1;

  const category = VALID_CATEGORIES.has(rawCategory as GalleryCategory)
    ? (rawCategory as GalleryCategory)
    : undefined;

  const result = await getGalleryPageData({
    category,
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize: 18,
  });

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow="Property & Culinary Visuals"
        title="Gallery"
        description="Explore all nine spaces and chapters of Relax in Tehatta—presented with natural colour fidelity and keyboard-accessible lightbox viewing."
        action={
          <Link
            href="/dining#reserve"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            <span>Plan Your Visit</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load gallery"
            description={
              result.error ||
              "Gallery images could not be retrieved right now."
            }
          />
        ) : (
          <GalleryBrowser
            initialData={result.data}
            initialCategory={category ?? "ALL"}
          />
        )}
      </div>
    </div>
  );
}
