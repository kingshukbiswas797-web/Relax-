import type { Metadata } from "next";
import Link from "next/link";
import type { DietaryType } from "@prisma/client";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout";
import { MenuCatalogClient } from "@/components/sections";
import { getMenuPageData } from "@/components/sections/public-data";
import { ErrorState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Restaurant & Menu",
  description:
    "Explore the Relax menu in Tehatta across Indian, Tandoor, Chinese, Pizza, Burgers, Signature Biryani, and Chef's Special Recommendations.",
  alternates: {
    canonical: "/menu",
  },
};

const VALID_DIETARY = new Set<DietaryType>(["VEG", "NON_VEG", "EGG", "VEGAN"]);

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawCategory =
    typeof sp.category === "string" ? sp.category.trim() : "";
  const rawDietary =
    typeof sp.dietaryType === "string" ? sp.dietaryType.trim() : "";
  const rawSearch = typeof sp.search === "string" ? sp.search.trim() : "";
  const rawPage = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) : 1;

  const dietaryType = VALID_DIETARY.has(rawDietary as DietaryType)
    ? (rawDietary as DietaryType)
    : undefined;

  const result = await getMenuPageData({
    categorySlug: rawCategory || undefined,
    dietaryType,
    search: rawSearch || undefined,
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize: 24,
  });

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow="Multi-Cuisine Kitchen"
        title="Restaurant & Menu"
        description="Signature dum biryani, clay-oven tandoor dishes, comforting Indian curries, wok-tossed Chinese, pizzas, and burgers prepared fresh in Tehatta."
        action={
          <Link
            href="/dining#reserve"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            <span>Request a Table</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load menu catalog"
            description={
              result.error ||
              "The menu database could not be reached right now. Please try again shortly."
            }
          />
        ) : (
          <MenuCatalogClient
            initialData={result.data}
            initialCategorySlug={rawCategory}
            initialDietaryType={dietaryType ?? "ALL"}
            initialSearch={rawSearch}
          />
        )}
      </div>
    </div>
  );
}
