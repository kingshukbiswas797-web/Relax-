"use client";

import * as React from "react";
import type { DietaryType } from "@prisma/client";
import { Flame, Search, Sparkles, X } from "lucide-react";
import { DIETARY_LABELS, formatPaiseToInr } from "@/components/forms/form-utils";
import type {
  MenuPageData,
  PublicMenuItem,
} from "@/components/sections/public-types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Pagination,
  SlotImage,
} from "@/components/ui";

export interface MenuCatalogClientProps {
  initialData: MenuPageData;
  initialCategorySlug?: string;
  initialDietaryType?: DietaryType | "ALL";
  initialSearch?: string;
}

const DIETARY_FILTERS: Array<{ value: DietaryType | "ALL"; label: string }> = [
  { value: "ALL", label: "All Diets" },
  { value: "VEG", label: "Veg" },
  { value: "NON_VEG", label: "Non-Veg" },
  { value: "EGG", label: "Egg" },
  { value: "VEGAN", label: "Vegan" },
];

function normalizeApiMenuItem(raw: Record<string, unknown>): PublicMenuItem {
  const cat =
    raw.category && typeof raw.category === "object"
      ? (raw.category as Record<string, unknown>)
      : {};

  return {
    id: String(raw.id ?? ""),
    categoryId: String(raw.categoryId ?? ""),
    categoryName:
      typeof raw.categoryName === "string"
        ? raw.categoryName
        : typeof cat.name === "string"
        ? cat.name
        : "Menu",
    categorySlug:
      typeof raw.categorySlug === "string"
        ? raw.categorySlug
        : typeof cat.slug === "string"
        ? cat.slug
        : "indian",
    name: String(raw.name ?? ""),
    slug: String(raw.slug ?? ""),
    description: typeof raw.description === "string" ? raw.description : null,
    priceInPaise:
      typeof raw.priceInPaise === "number" ? raw.priceInPaise : null,
    currency: typeof raw.currency === "string" ? raw.currency : "INR",
    priceDisplayLabel:
      typeof raw.priceDisplayLabel === "string" ? raw.priceDisplayLabel : null,
    dietaryType: (raw.dietaryType as DietaryType) ?? "VEG",
    specialTags: Array.isArray(raw.specialTags)
      ? raw.specialTags.filter((t): t is string => typeof t === "string")
      : [],
    spiceLevel: typeof raw.spiceLevel === "number" ? raw.spiceLevel : null,
    isFeatured: Boolean(raw.isFeatured),
    isRecommended: Boolean(raw.isRecommended),
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : null,
    imageAlt: typeof raw.imageAlt === "string" ? raw.imageAlt : null,
    slotKey: typeof raw.slotKey === "string" ? raw.slotKey : null,
    displayOrder: typeof raw.displayOrder === "number" ? raw.displayOrder : 0,
  };
}

export function MenuCatalogClient({
  initialData,
  initialCategorySlug = "",
  initialDietaryType = "ALL",
  initialSearch = "",
}: MenuCatalogClientProps) {
  const [categorySlug, setCategorySlug] = React.useState(initialCategorySlug);
  const [dietaryType, setDietaryType] = React.useState<DietaryType | "ALL">(
    initialDietaryType
  );
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = React.useState(initialSearch);

  const [items, setItems] = React.useState<PublicMenuItem[]>(initialData.items);
  const [page, setPage] = React.useState(initialData.page);
  const [totalPages, setTotalPages] = React.useState(initialData.totalPages);
  const [total, setTotal] = React.useState(initialData.total);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchMenu = React.useCallback(
    async (opts: {
      category: string;
      diet: DietaryType | "ALL";
      search: string;
      targetPage: number;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(opts.targetPage),
          pageSize: String(initialData.pageSize),
        });
        if (opts.category) params.set("category", opts.category);
        if (opts.diet !== "ALL") params.set("dietaryType", opts.diet);
        if (opts.search.trim()) params.set("search", opts.search.trim());

        const res = await fetch(`/api/menu?${params.toString()}`);
        const payload = await res.json().catch(() => null);
        if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
          setError(
            payload?.error?.message || "Unable to load menu items right now."
          );
          return;
        }

        const nextItems = (payload.data as Array<Record<string, unknown>>).map(
          normalizeApiMenuItem
        );
        setItems(nextItems);
        setPage(payload.meta?.page ?? opts.targetPage);
        setTotalPages(payload.meta?.totalPages ?? 1);
        setTotal(payload.meta?.total ?? nextItems.length);
      } catch {
        setError("Network error while loading the menu catalog.");
      } finally {
        setLoading(false);
      }
    },
    [initialData.pageSize]
  );

  function handleCategoryChange(nextCategory: string) {
    setCategorySlug(nextCategory);
    void fetchMenu({
      category: nextCategory,
      diet: dietaryType,
      search: appliedSearch,
      targetPage: 1,
    });
  }

  function handleDietaryChange(nextDiet: DietaryType | "ALL") {
    setDietaryType(nextDiet);
    void fetchMenu({
      category: categorySlug,
      diet: nextDiet,
      search: appliedSearch,
      targetPage: 1,
    });
  }

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setAppliedSearch(cleaned);
    void fetchMenu({
      category: categorySlug,
      diet: dietaryType,
      search: cleaned,
      targetPage: 1,
    });
  }

  function handleResetFilters() {
    setCategorySlug("");
    setDietaryType("ALL");
    setSearchInput("");
    setAppliedSearch("");
    void fetchMenu({
      category: "",
      diet: "ALL",
      search: "",
      targetPage: 1,
    });
  }

  const activeCategoryObj = React.useMemo(
    () => initialData.categories.find((c) => c.slug === categorySlug) ?? null,
    [initialData.categories, categorySlug]
  );

  const showRecommendedStrip =
    !categorySlug &&
    dietaryType === "ALL" &&
    !appliedSearch &&
    page === 1 &&
    initialData.recommendedItems.length > 0;

  return (
    <div className="space-y-10">
      {/* Category Tabs + Search + Dietary Filters */}
      <div className="space-y-5 rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0] p-5 sm:p-6">
        <div
          role="tablist"
          aria-label="Menu categories"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categorySlug === ""}
            onClick={() => handleCategoryChange("")}
            className={[
              "inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              categorySlug === ""
                ? "border-[#4A3728] bg-[#4A3728] text-[#F5EFE6]"
                : "border-[#4A3728]/25 bg-[#F5EFE6] text-[#4A3728] hover:bg-[#4A3728]/8",
            ].join(" ")}
          >
            All Categories
          </button>

          {initialData.categories.map((cat) => {
            const isActive = categorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleCategoryChange(cat.slug)}
                className={[
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "border-[#4A3728] bg-[#4A3728] text-[#F5EFE6]"
                    : "border-[#4A3728]/25 bg-[#F5EFE6] text-[#4A3728] hover:bg-[#4A3728]/8",
                ].join(" ")}
              >
                <span>{cat.name}</span>
                {cat.itemCount > 0 ? (
                  <span className="text-xs opacity-75">({cat.itemCount})</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-4 border-t border-[#4A3728]/10 pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Dietary filter">
            {DIETARY_FILTERS.map((df) => {
              const selected = dietaryType === df.value;
              return (
                <button
                  key={df.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleDietaryChange(df.value)}
                  className={[
                    "inline-flex min-h-[40px] items-center rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    selected
                      ? "border-[#7B8B6F] bg-[#7B8B6F]/25 text-[#2A2A2A]"
                      : "border-[#4A3728]/20 bg-[#F5EFE6] text-[#4A3728] hover:bg-[#4A3728]/8",
                  ].join(" ")}
                >
                  {df.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full gap-2 lg:max-w-md"
          >
            <div className="relative flex-1">
              <Input
                aria-label="Search menu dishes"
                placeholder="Search biryani, tandoor, paneer..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}>
              Search
            </Button>
            {(categorySlug || dietaryType !== "ALL" || appliedSearch) ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                aria-label="Reset menu filters"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null}
          </form>
        </div>

        {activeCategoryObj?.description ? (
          <p className="border-t border-[#4A3728]/10 pt-3 text-sm leading-relaxed text-[#2A2A2A]/80">
            <strong className="font-semibold text-[#4A3728]">
              {activeCategoryObj.name}:
            </strong>{" "}
            {activeCategoryObj.description}
          </p>
        ) : null}
      </div>

      {/* Special Recommendations Prominence Strip */}
      {showRecommendedStrip ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl">
              Chef&apos;s Special Recommendations
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {initialData.recommendedItems.map((item) => {
              const dietary = DIETARY_LABELS[item.dietaryType];
              const priceLabel =
                item.priceDisplayLabel ||
                formatPaiseToInr(
                  item.priceInPaise,
                  "Price available on request"
                );
              return (
                <Card
                  key={`rec-${item.id}`}
                  tone="oat"
                  className="flex flex-col justify-between border-[#A44A3F]/25"
                >
                  <CardContent className="space-y-2.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={dietary.badgeVariant}>
                        {dietary.label}
                      </Badge>
                      <Badge variant="rust">Recommended</Badge>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      {item.name}
                    </h3>
                    <p className="text-xs font-medium text-[#2A2A2A]/70">
                      {item.categoryName}
                    </p>
                    <p className="text-xs font-semibold text-[#4A3728]">
                      {priceLabel}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Main Dish Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#2A2A2A]/75">
          <p>
            Showing {items.length} of {total} available dish
            {total === 1 ? "" : "es"}
            {activeCategoryObj ? ` in ${activeCategoryObj.name}` : ""}
            {appliedSearch ? ` matching "${appliedSearch}"` : ""}.
          </p>
          <p className="text-xs text-[#2A2A2A]/65">
            Prices are updated directly by the Relax kitchen team.
          </p>
        </div>

        {loading ? (
          <LoadingState count={6} label="Loading menu dishes" />
        ) : error ? (
          <ErrorState
            title="Unable to load menu"
            description={error}
            onRetry={() =>
              void fetchMenu({
                category: categorySlug,
                diet: dietaryType,
                search: appliedSearch,
                targetPage: page,
              })
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="No dishes match your filter"
            description="Try clearing your search or choosing a different cuisine category or dietary filter."
            actionLabel="Reset Menu Filters"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const dietary = DIETARY_LABELS[item.dietaryType];
              const priceLabel =
                item.priceDisplayLabel ||
                formatPaiseToInr(
                  item.priceInPaise,
                  "Price available on request"
                );
              const fallbackSlot =
                item.categorySlug === "biryani"
                  ? "signature_biryani"
                  : `category_${item.categorySlug}`;

              return (
                <Card
                  key={item.id}
                  tone="warm"
                  className="flex flex-col overflow-hidden"
                >
                  <SlotImage
                    slotKey={item.slotKey || fallbackSlot}
                    overrides={initialData.imageSlotOverrides}
                    src={item.imageUrl}
                    alt={item.imageAlt || item.name}
                    aspectRatio="4:3"
                    roundedClassName="rounded-none"
                  />
                  <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={dietary.badgeVariant}>
                          {dietary.label}
                        </Badge>
                        <Badge variant="oat">{item.categoryName}</Badge>
                        {item.isFeatured ? (
                          <Badge variant="rust">Signature</Badge>
                        ) : null}
                        {item.isRecommended ? (
                          <Badge variant="sage">Chef&apos;s Pick</Badge>
                        ) : null}
                      </div>

                      <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
                        {item.name}
                      </h3>

                      {item.description ? (
                        <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                          {item.description}
                        </p>
                      ) : null}

                      {item.specialTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.specialTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-[#EDE4D7] px-2 py-0.5 text-[11px] font-medium text-[#4A3728]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4A3728]/10 pt-3">
                      <span className="text-sm font-semibold text-[#4A3728]">
                        {priceLabel}
                      </span>
                      {item.spiceLevel !== null && item.spiceLevel > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#2A2A2A]/75">
                          <Flame
                            className="h-3.5 w-3.5 text-[#A44A3F]"
                            aria-hidden="true"
                          />
                          Spice {item.spiceLevel}/5
                        </span>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={(nextPage) =>
            void fetchMenu({
              category: categorySlug,
              diet: dietaryType,
              search: appliedSearch,
              targetPage: nextPage,
            })
          }
        />
      </section>
    </div>
  );
}
