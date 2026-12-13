"use client";

import * as React from "react";
import {
  Flame,
  RotateCcw,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  MenuRowSkeleton,
  Pagination,
  SlotImage,
  type BadgeVariant,
} from "@/components/ui";
import {
  isValidImageSlotKey,
  type ImageSlotKey,
  type ResolvedImageSlot,
} from "@/lib/image-slots";
import {
  formatMenuPrice,
  type DietaryTypeValue,
  type HomepageSectionsCopy,
  type PublicMenuCategory,
  type PublicMenuItem,
} from "./public-types";

export interface MenuCatalogClientProps {
  initialCategories: PublicMenuCategory[];
  initialItems: PublicMenuItem[];
  initialMeta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  initialCategorySlug?: string;
  imageSlots: Record<ImageSlotKey, ResolvedImageSlot>;
  homepageSections: HomepageSectionsCopy;
}

type DietaryFilter = "ALL" | DietaryTypeValue;

const DIETARY_OPTIONS: Array<{ value: DietaryFilter; label: string }> = [
  { value: "ALL", label: "All Dietary" },
  { value: "VEG", label: "Vegetarian" },
  { value: "NON_VEG", label: "Non-Veg" },
  { value: "VEGAN", label: "Vegan" },
  { value: "EGG", label: "Contains Egg" },
];

const DIETARY_BADGE: Record<
  DietaryTypeValue,
  { label: string; variant: BadgeVariant }
> = {
  VEG: { label: "Vegetarian", variant: "veg" },
  NON_VEG: { label: "Non-Veg", variant: "nonVeg" },
  VEGAN: { label: "Vegan", variant: "vegan" },
  EGG: { label: "Contains Egg", variant: "egg" },
};

export function MenuCatalogClient({
  initialCategories,
  initialItems,
  initialMeta,
  initialCategorySlug = "",
  imageSlots,
  homepageSections,
}: MenuCatalogClientProps) {
  const [categories, setCategories] =
    React.useState<PublicMenuCategory[]>(initialCategories);
  const [items, setItems] = React.useState<PublicMenuItem[]>(initialItems);
  const [meta, setMeta] = React.useState(initialMeta);

  const [selectedCategory, setSelectedCategory] =
    React.useState<string>(initialCategorySlug);
  const [selectedDietary, setSelectedDietary] =
    React.useState<DietaryFilter>("ALL");
  const [searchInput, setSearchInput] = React.useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = React.useState<string>("");
  const [page, setPage] = React.useState<number>(initialMeta.page || 1);

  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const searchTimerRef = React.useRef<number | null>(null);
  const resultsTopRef = React.useRef<HTMLDivElement>(null);

  const fetchCategories = React.useCallback(async () => {
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        data?: PublicMenuCategory[];
      };
      if (json.ok && Array.isArray(json.data)) {
        setCategories(json.data);
      }
    } catch {
      // Keep existing categories if network momentarily fails
    }
  }, []);

  React.useEffect(() => {
    if (initialCategories.length > 0) return;

    let cancelled = false;
    async function hydrateCategories() {
      try {
        const res = await fetch("/api/categories", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          ok?: boolean;
          data?: PublicMenuCategory[];
        };
        if (!cancelled && json.ok && Array.isArray(json.data)) {
          setCategories(json.data);
        }
      } catch {
        // Ignore transient hydration errors
      }
    }

    void hydrateCategories();
    return () => {
      cancelled = true;
    };
  }, [initialCategories.length]);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const runMenuQuery = React.useCallback(
    async (next: {
      category: string;
      dietary: DietaryFilter;
      search: string;
      page: number;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams();
        params.set("page", String(next.page));
        params.set("limit", "12");
        if (next.category) {
          params.set("category", next.category);
        }
        if (next.dietary !== "ALL") {
          params.set("dietary", next.dietary);
        }
        if (next.search) {
          params.set("search", next.search);
        }

        const res = await fetch(`/api/menu?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const json = (await res.json()) as {
          ok?: boolean;
          data?: PublicMenuItem[];
          meta?: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
          };
          error?: { message?: string };
        };

        if (!res.ok || !json.ok || !Array.isArray(json.data)) {
          throw new Error(
            json.error?.message || "Unable to load menu items right now."
          );
        }

        setItems(json.data);
        setMeta(
          json.meta ?? {
            page: next.page,
            limit: 12,
            total: json.data.length,
            totalPages: 1,
          }
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load menu items right now."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    setPage(1);
    void runMenuQuery({
      category: slug,
      dietary: selectedDietary,
      search: debouncedSearch,
      page: 1,
    });
  };

  const handleDietaryChange = (dietary: DietaryFilter) => {
    setSelectedDietary(dietary);
    setPage(1);
    void runMenuQuery({
      category: selectedCategory,
      dietary,
      search: debouncedSearch,
      page: 1,
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }

    const normalized = value.trim();
    searchTimerRef.current = window.setTimeout(() => {
      setDebouncedSearch(normalized);
      setPage(1);
      void runMenuQuery({
        category: selectedCategory,
        dietary: selectedDietary,
        search: normalized,
        page: 1,
      });
    }, 300);
  };

  const handleClearSearch = () => {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    void runMenuQuery({
      category: selectedCategory,
      dietary: selectedDietary,
      search: "",
      page: 1,
    });
  };

  const handleResetFilters = () => {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    setSelectedCategory("");
    setSelectedDietary("ALL");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    void runMenuQuery({
      category: "",
      dietary: "ALL",
      search: "",
      page: 1,
    });
  };

  const handleRetry = () => {
    if (categories.length === 0) {
      void fetchCategories();
    }
    void runMenuQuery({
      category: selectedCategory,
      dietary: selectedDietary,
      search: debouncedSearch,
      page,
    });
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    void runMenuQuery({
      category: selectedCategory,
      dietary: selectedDietary,
      search: debouncedSearch,
      page: nextPage,
    });
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const hasActiveFilters =
    Boolean(selectedCategory) ||
    selectedDietary !== "ALL" ||
    Boolean(debouncedSearch);

  const biryaniSlot = imageSlots.signature_biryani;

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Signature Biryani Spotlight Banner */}
      <section
        aria-labelledby="menu-biryani-spotlight"
        className="overflow-hidden rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] shadow-[0_8px_28px_rgba(74,55,40,0.06)]"
      >
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SlotImage
              slotKey="signature_biryani"
              src={biryaniSlot.imageUrl}
              alt={biryaniSlot.altText}
              aspectRatio="4:3"
              priority
            />
          </div>
          <div className="space-y-4 p-6 sm:p-8 lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#A44A3F]">
              <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Signature Kitchen Highlight</span>
            </div>
            <h2
              id="menu-biryani-spotlight"
              className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl"
            >
              {homepageSections.biryaniSpotlightTitle}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#5C534B] sm:text-base">
              {homepageSections.biryaniSpotlightSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant={selectedCategory === "biryani" ? "secondary" : "primary"}
                size="md"
                onClick={() => handleCategoryChange("biryani")}
              >
                {selectedCategory === "biryani"
                  ? "Showing Biryani Dishes"
                  : "Filter to Biryani"}
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => handleCategoryChange("special-recommendations")}
              >
                View Special Recommendations
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Category Tabs */}
      <section
        ref={resultsTopRef}
        aria-labelledby="menu-browse-heading"
        className="space-y-6"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="menu-browse-heading"
              className="font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl"
            >
              {activeCategoryObj ? activeCategoryObj.name : "Complete Kitchen Menu"}
            </h2>
            <p className="mt-1 text-sm text-[#5C534B]">
              {activeCategoryObj?.description ||
                "Filter by category, dietary preference, or dish name."}
            </p>
          </div>

          <div className="w-full md:w-80">
            <div className="relative">
              <Input
                label="Search dishes"
                type="search"
                placeholder="Search biryani, tandoor, paneer..."
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 pr-9"
              />
              <Search
                className="pointer-events-none absolute left-3.5 bottom-3.5 h-4 w-4 text-[#5C534B]"
                aria-hidden="true"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-2.5 bottom-2.5 inline-flex h-7 w-7 items-center justify-center rounded text-[#5C534B] hover:bg-[#E6DDD0] hover:text-[#4A3728] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Menu categories"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === ""}
            onClick={() => handleCategoryChange("")}
            className={[
              "inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
              selectedCategory === ""
                ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]",
            ].join(" ")}
          >
            <span>All Categories</span>
          </button>

          {categories.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleCategoryChange(cat.slug)}
                className={[
                  "inline-flex min-h-[44px] items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                  isActive
                    ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                    : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]",
                ].join(" ")}
              >
                <span>{cat.name}</span>
                <span
                  className={[
                    "rounded-full px-2 py-0.5 text-xs",
                    isActive
                      ? "bg-[#FAF6F0]/20 text-[#FAF6F0]"
                      : "bg-[#E6DDD0] text-[#5C534B]",
                  ].join(" ")}
                >
                  {cat.itemCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dietary Filter Pills + Result Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[#E6DDD0] py-4">
          <div
            role="group"
            aria-label="Dietary preference"
            className="flex flex-wrap items-center gap-2"
          >
            {DIETARY_OPTIONS.map((opt) => {
              const isSelected = selectedDietary === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleDietaryChange(opt.value)}
                  className={[
                    "inline-flex min-h-[40px] items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    isSelected
                      ? "border-[#A44A3F] bg-[#A44A3F] text-[#FAF6F0]"
                      : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-sm text-[#5C534B]">
            <span aria-live="polite">
              {isLoading
                ? "Updating menu..."
                : `${meta.total} ${meta.total === 1 ? "dish" : "dishes"} shown`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#A44A3F] hover:bg-[#F8EAE8] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Catalog Results Area */}
        {errorMessage ? (
          <ErrorState
            title="Could not load menu items"
            description={errorMessage}
            action={
              <Button variant="primary" size="sm" onClick={handleRetry}>
                Retry
              </Button>
            }
          />
        ) : isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, idx) => (
              <MenuRowSkeleton key={idx} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No matching dishes found"
            description={
              hasActiveFilters
                ? "Try clearing your search or switching to another category or dietary filter."
                : "Menu items will appear here once published in the Relax CMS."
            }
            icon={<UtensilsCrossed className="h-5 w-5" aria-hidden="true" />}
            action={
              hasActiveFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                >
                  Clear All Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const dietary = DIETARY_BADGE[item.dietaryType];
                const slotKey: ImageSlotKey =
                  item.imageSlotKey && isValidImageSlotKey(item.imageSlotKey)
                    ? item.imageSlotKey
                    : item.category.slug === "biryani"
                      ? "signature_biryani"
                      : "food_categories";
                const slot = imageSlots[slotKey];
                const dishImageSrc =
                  item.imageUrl && item.imageUrl.trim()
                    ? item.imageUrl.trim()
                    : slot.imageUrl;

                return (
                  <Card
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      <SlotImage
                        slotKey={slotKey}
                        src={dishImageSrc}
                        alt={`${item.name} — ${item.category.name}`}
                        aspectRatio="4:3"
                      />
                      <CardHeader className="pb-3">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <Badge variant={dietary.variant}>
                            {dietary.label}
                          </Badge>
                          <Badge variant="outline">{item.category.name}</Badge>
                          {item.isSpecialRecommendation && (
                            <Badge variant="rust">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              <span>Special</span>
                            </Badge>
                          )}
                        </div>
                        <CardTitle>{item.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <CardDescription>{item.description}</CardDescription>
                        {(item.spiceLevel || item.tags.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.spiceLevel && (
                              <span className="rounded bg-[#E8EDE4] px-2 py-0.5 text-xs font-medium text-[#4B5941]">
                                Spice: {item.spiceLevel}
                              </span>
                            )}
                            {item.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-[#E6DDD0]/70 px-2 py-0.5 text-xs text-[#4A3728]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </div>
                    <div className="border-t border-[#E6DDD0] bg-[#F5EFE6]/60 px-6 py-3.5 text-sm font-semibold text-[#4A3728]">
                      {formatMenuPrice(item.price, item.priceNote, item.currency)}
                    </div>
                  </Card>
                );
              })}
            </div>

            <Pagination
              currentPage={meta.page}
              totalPages={meta.totalPages}
              onPageChange={handlePageChange}
              className="pt-4"
            />
          </>
        )}
      </section>
    </div>
  );
}
