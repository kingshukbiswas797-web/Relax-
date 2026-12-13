import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout";
import {
  MenuCatalogClient,
  loadMenuPageInitialData,
} from "@/components/sections";
import { buttonVariants } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Restaurant & Menu",
  description:
    "Explore the Relax kitchen menu in Tehatta: signature slow-cooked dum biryani, Indian curries, clay-oven tandoor, Chinese, pizza, burgers, and chef recommendations.",
};

interface MenuPageProps {
  searchParams?: Promise<{ category?: string }>;
}

export default async function MenuPage({ searchParams }: MenuPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const initialCategorySlug =
    typeof resolvedSearchParams.category === "string"
      ? resolvedSearchParams.category.trim()
      : "";

  const data = await loadMenuPageInitialData(initialCategorySlug || undefined);

  return (
    <>
      <PageHeader
        title="Restaurant & Menu"
        description="Signature dum biryani, clay-oven tandoor favourites, Indian curries, wok-tossed Chinese, freshly baked pizzas, burgers, and chef recommendations."
        action={
          <Link
            href="/dining#reserve-table"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Reserve a Table
          </Link>
        }
      />

      <MenuCatalogClient
        key={initialCategorySlug || "all"}
        initialCategories={data.categories}
        initialItems={data.initialItems}
        initialMeta={data.initialMeta}
        initialCategorySlug={initialCategorySlug}
        imageSlots={data.imageSlots}
        homepageSections={data.homepageSections}
      />
    </>
  );
}
