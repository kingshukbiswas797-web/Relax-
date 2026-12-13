"use client";

import * as React from "react";
import { Expand, Images } from "lucide-react";
import {
  Badge,
  Button,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Pagination,
  SlotImage,
  type SlotAspectRatio,
} from "@/components/ui";
import { isValidImageSlotKey } from "@/lib/image-slots";
import {
  GALLERY_CATEGORY_LABELS,
  type GalleryImageItem,
  GalleryLightbox,
} from "./GalleryLightbox";

const CATEGORY_TABS: Array<{ key: string; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "FOOD", label: "Food" },
  { key: "BIRYANI", label: "Biryani" },
  { key: "RESTAURANT_INTERIORS", label: "Restaurant Interiors" },
  { key: "AC_DINING", label: "AC Dining" },
  { key: "COTTAGE_SEATING", label: "Cottage Seating" },
  { key: "GARDEN", label: "Garden" },
  { key: "LAWN", label: "Lawn" },
  { key: "ROOMS", label: "Rooms" },
  { key: "EXTERIOR", label: "Exterior" },
];

export interface GalleryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GalleryBrowserProps {
  initialItems: GalleryImageItem[];
  initialMeta: GalleryMeta;
  initialCategory?: string;
}

function toSlotAspectRatio(raw: string): SlotAspectRatio {
  if (
    raw === "16:9" ||
    raw === "4:3" ||
    raw === "16:10" ||
    raw === "1:1" ||
    raw === "3:2"
  ) {
    return raw;
  }
  return "4:3";
}

export function GalleryBrowser({
  initialItems,
  initialMeta,
  initialCategory = "ALL",
}: GalleryBrowserProps) {
  const [activeCategory, setActiveCategory] = React.useState<string>(initialCategory);
  const [items, setItems] = React.useState<GalleryImageItem[]>(initialItems);
  const [meta, setMeta] = React.useState<GalleryMeta>(initialMeta);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const isFirstMountRef = React.useRef(true);

  const fetchGallery = React.useCallback(
    async (category: string, page: number) => {
      setIsLoading(true);
      setErrorMessage(null);
      setLightboxIndex(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(meta.limit || 12),
        });
        if (category !== "ALL") {
          params.set("category", category);
        }

        const response = await fetch(`/api/gallery?${params.toString()}`);
        const json = (await response.json().catch(() => null)) as {
          ok?: boolean;
          data?: GalleryImageItem[];
          meta?: GalleryMeta;
          error?: { message?: string };
        } | null;

        if (!response.ok || !json?.ok || !Array.isArray(json.data)) {
          setErrorMessage(
            json?.error?.message || "Unable to load gallery images right now."
          );
          return;
        }

        setItems(json.data);
        setMeta(
          json.meta ?? {
            page,
            limit: meta.limit || 12,
            total: json.data.length,
            totalPages: 1,
          }
        );
      } catch {
        setErrorMessage("Network error while loading gallery photos.");
      } finally {
        setIsLoading(false);
      }
    },
    [meta.limit]
  );

  React.useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
  }, []);

  function handleCategoryChange(nextCategory: string) {
    setActiveCategory(nextCategory);
    void fetchGallery(nextCategory, 1);
  }

  function handlePageChange(nextPage: number) {
    void fetchGallery(activeCategory, nextPage);
    const gridEl = document.getElementById("gallery-grid-top");
    gridEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-8" id="gallery-grid-top">
      <div
        role="tablist"
        aria-label="Filter gallery by category"
        className="flex flex-wrap gap-2"
      >
        {CATEGORY_TABS.map((tab) => {
          const selected = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => handleCategoryChange(tab.key)}
              className={[
                "inline-flex min-h-[44px] items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                selected
                  ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                  : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728] hover:bg-[#E6DDD0]/50",
              ].join(" ")}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-[#5C534B]">
        <span>
          Showing {items.length} of {meta.total} visual{meta.total === 1 ? "" : "s"}
          {activeCategory !== "ALL"
            ? ` in ${GALLERY_CATEGORY_LABELS[activeCategory] ?? activeCategory}`
            : ""}
        </span>
        {meta.totalPages > 1 && (
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Could not load gallery"
          description={errorMessage}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => fetchGallery(activeCategory, meta.page)}
            >
              Retry
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Images className="h-5 w-5" aria-hidden="true" />}
          title="No photos in this category yet"
          description="Relax staff can upload real property, culinary, and event photos in the Admin CMS at any time."
          action={
            activeCategory !== "ALL" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCategoryChange("ALL")}
              >
                View All Categories
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
            {items.map((item, idx) => {
              const slotKey =
                item.imageSlotKey && isValidImageSlotKey(item.imageSlotKey)
                  ? item.imageSlotKey
                  : "gallery";
              const categoryLabel =
                GALLERY_CATEGORY_LABELS[item.category] ?? item.category;

              return (
                <article
                  key={item.id}
                  className="break-inside-avoid mb-6 overflow-hidden rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] transition-shadow hover:shadow-[0_6px_24px_rgba(74,55,40,0.08)]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Open ${item.title} in full view`}
                    className="group relative block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F] focus-visible:ring-inset"
                  >
                    <SlotImage
                      slotKey={slotKey}
                      src={item.imageUrl}
                      alt={item.altText}
                      aspectRatio={toSlotAspectRatio(item.aspectRatio)}
                      imgClassName="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-3 top-3 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-[#36271C]/80 text-[#FAF6F0] opacity-85 transition-opacity group-hover:opacity-100"
                    >
                      <Expand className="h-4 w-4" />
                    </span>

                    <div className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="default">{categoryLabel}</Badge>
                        {item.width && item.height && (
                          <span className="text-[11px] text-[#5C534B]">
                            {item.width} × {item.height}
                          </span>
                        )}
                      </div>
                      <h2 className="font-serif text-xl font-semibold text-[#4A3728]">
                        {item.title}
                      </h2>
                      {item.caption && (
                        <p className="text-sm leading-relaxed text-[#5C534B]">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            onPageChange={handlePageChange}
            className="pt-2"
          />
        </>
      )}

      <GalleryLightbox
        items={items}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(nextIndex) => setLightboxIndex(nextIndex)}
      />
    </div>
  );
}
