"use client";

import * as React from "react";
import type { GalleryCategory } from "@prisma/client";
import { Expand } from "lucide-react";
import {
  GALLERY_CATEGORIES_ORDERED,
  GALLERY_CATEGORY_LABELS,
} from "@/components/forms/form-utils";
import { GalleryLightbox } from "@/components/gallery/GalleryLightbox";
import type {
  GalleryPageData,
  PublicGalleryImage,
} from "@/components/sections/public-types";
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  SlotImage,
} from "@/components/ui";

export interface GalleryBrowserProps {
  initialData: GalleryPageData;
  initialCategory?: GalleryCategory | "ALL";
}

function normalizeAspect(ratio: string): "16:9" | "4:3" | "3:2" | "1:1" {
  if (ratio === "16:9" || ratio === "4:3" || ratio === "3:2" || ratio === "1:1") {
    return ratio;
  }
  return "4:3";
}

export function GalleryBrowser({
  initialData,
  initialCategory = "ALL",
}: GalleryBrowserProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<
    GalleryCategory | "ALL"
  >(initialCategory);
  const [images, setImages] = React.useState<PublicGalleryImage[]>(
    initialData.images
  );
  const [page, setPage] = React.useState(initialData.page);
  const [totalPages, setTotalPages] = React.useState(initialData.totalPages);
  const [total, setTotal] = React.useState(initialData.total);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const totalAllCount = React.useMemo(
    () =>
      Object.values(initialData.categoryCounts).reduce(
        (sum, count) => sum + (count ?? 0),
        0
      ),
    [initialData.categoryCounts]
  );

  const fetchGallery = React.useCallback(
    async (category: GalleryCategory | "ALL", targetPage: number) => {
      setLoading(true);
      setError(null);
      setLightboxIndex(null);

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: String(initialData.pageSize),
        });
        if (category !== "ALL") {
          params.set("category", category);
        }

        const res = await fetch(`/api/gallery?${params.toString()}`);
        const payload = await res.json().catch(() => null);
        if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
          setError(
            payload?.error?.message || "Unable to load gallery photos right now."
          );
          return;
        }

        const nextImages = (payload.data as Array<Record<string, unknown>>).map(
          (row) => ({
            id: String(row.id ?? ""),
            title: String(row.title ?? ""),
            caption: typeof row.caption === "string" ? row.caption : null,
            altText: String(row.altText ?? row.title ?? ""),
            category: row.category as GalleryCategory,
            slotKey: typeof row.slotKey === "string" ? row.slotKey : null,
            imageUrl: String(row.imageUrl ?? "/placeholders/gallery.svg"),
            aspectRatio:
              typeof row.aspectRatio === "string" ? row.aspectRatio : "4:3",
            width: typeof row.width === "number" ? row.width : null,
            height: typeof row.height === "number" ? row.height : null,
            isFeatured: Boolean(row.isFeatured),
            displayOrder:
              typeof row.displayOrder === "number" ? row.displayOrder : 0,
          })
        );

        setImages(nextImages);
        setPage(payload.meta?.page ?? targetPage);
        setTotalPages(payload.meta?.totalPages ?? 1);
        setTotal(payload.meta?.total ?? nextImages.length);
      } catch {
        setError("Network error while loading gallery photos.");
      } finally {
        setLoading(false);
      }
    },
    [initialData.pageSize]
  );

  function handleCategorySelect(nextCategory: GalleryCategory | "ALL") {
    setSelectedCategory(nextCategory);
    void fetchGallery(nextCategory, 1);
  }

  function handlePageChange(nextPage: number) {
    void fetchGallery(selectedCategory, nextPage);
  }

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Gallery categories"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "ALL"}
          onClick={() => handleCategorySelect("ALL")}
          className={[
            "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            selectedCategory === "ALL"
              ? "border-[#4A3728] bg-[#4A3728] text-[#F5EFE6]"
              : "border-[#4A3728]/25 bg-[#FAF6F0] text-[#4A3728] hover:bg-[#4A3728]/8",
          ].join(" ")}
        >
          <span>All</span>
          {totalAllCount > 0 ? (
            <span className="text-xs opacity-75">({totalAllCount})</span>
          ) : null}
        </button>

        {GALLERY_CATEGORIES_ORDERED.map((category) => {
          const count = initialData.categoryCounts[category] ?? 0;
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleCategorySelect(category)}
              className={[
                "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                isSelected
                  ? "border-[#4A3728] bg-[#4A3728] text-[#F5EFE6]"
                  : "border-[#4A3728]/25 bg-[#FAF6F0] text-[#4A3728] hover:bg-[#4A3728]/8",
              ].join(" ")}
            >
              <span>{GALLERY_CATEGORY_LABELS[category]}</span>
              {count > 0 ? (
                <span className="text-xs opacity-75">({count})</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#2A2A2A]/75">
        <p>
          Showing {images.length} of {total} photo{total === 1 ? "" : "s"}
          {selectedCategory !== "ALL"
            ? ` in ${GALLERY_CATEGORY_LABELS[selectedCategory]}`
            : ""}
          . Select any frame to inspect in full detail.
        </p>
      </div>

      {loading ? (
        <LoadingState count={6} label="Loading gallery photographs" />
      ) : error ? (
        <ErrorState
          title="Unable to load gallery"
          description={error}
          onRetry={() => void fetchGallery(selectedCategory, page)}
        />
      ) : images.length === 0 ? (
        <EmptyState
          title="No photos in this category yet"
          description="Our team can upload photography for this space directly from the Relax CMS."
          actionLabel={selectedCategory !== "ALL" ? "View all categories" : undefined}
          onAction={
            selectedCategory !== "ALL"
              ? () => handleCategorySelect("ALL")
              : undefined
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((item, idx) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0]"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open ${item.title} in lightbox`}
                className="group relative block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <SlotImage
                  slotKey={item.slotKey || "gallery_events_ambience"}
                  overrides={initialData.imageSlotOverrides}
                  src={item.imageUrl}
                  alt={item.altText || item.title}
                  aspectRatio={normalizeAspect(item.aspectRatio)}
                  roundedClassName="rounded-none"
                />
                <div className="flex items-center justify-between gap-3 border-t border-[#4A3728]/10 px-4 py-3.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="oat">
                        {GALLERY_CATEGORY_LABELS[item.category]}
                      </Badge>
                      {item.isFeatured ? (
                        <Badge variant="sage">Featured</Badge>
                      ) : null}
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#4A3728]">
                      {item.title}
                    </h2>
                    {item.caption ? (
                      <p className="line-clamp-2 text-xs leading-relaxed text-[#2A2A2A]/75">
                        {item.caption}
                      </p>
                    ) : null}
                  </div>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#4A3728]/20 bg-[#F5EFE6] text-[#4A3728] transition-colors group-hover:bg-[#4A3728] group-hover:text-[#F5EFE6]"
                  >
                    <Expand className="h-4 w-4" />
                  </span>
                </div>
              </button>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      <GalleryLightbox
        images={images}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={setLightboxIndex}
      />
    </div>
  );
}
