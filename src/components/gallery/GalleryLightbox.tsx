"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui";

export interface GalleryImageItem {
  id: string;
  title: string;
  altText: string;
  caption: string | null;
  category: string;
  imageUrl: string;
  imageSlotKey: string | null;
  aspectRatio: string;
  width: number | null;
  height: number | null;
  isFeatured: boolean;
}

export const GALLERY_CATEGORY_LABELS: Record<string, string> = {
  FOOD: "Food",
  BIRYANI: "Biryani",
  RESTAURANT_INTERIORS: "Restaurant Interiors",
  AC_DINING: "AC Dining",
  COTTAGE_SEATING: "Cottage Seating",
  GARDEN: "Garden",
  LAWN: "Lawn",
  ROOMS: "Rooms",
  EXTERIOR: "Exterior",
};

export interface GalleryLightboxProps {
  items: GalleryImageItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function GalleryLightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const currentItem = isOpen ? items[activeIndex] : null;
  const total = items.length;

  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const wasOpenRef = React.useRef(false);

  const goPrev = React.useCallback(() => {
    if (activeIndex === null || total <= 1) return;
    onNavigate((activeIndex - 1 + total) % total);
  }, [activeIndex, total, onNavigate]);

  const goNext = React.useCallback(() => {
    if (activeIndex === null || total <= 1) return;
    onNavigate((activeIndex + 1) % total);
  }, [activeIndex, total, onNavigate]);

  React.useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      wasOpenRef.current = true;

      const focusTimer = window.setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 10);

      return () => window.clearTimeout(focusTimer);
    }

    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose, goPrev, goNext]);

  if (!isOpen || !currentItem || activeIndex === null) {
    return null;
  }

  const categoryLabel =
    GALLERY_CATEGORY_LABELS[currentItem.category] ?? currentItem.category;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2A2A]/85 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gallery-lightbox-title"
        aria-describedby="gallery-lightbox-caption"
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#D5C8B6]/40 bg-[#FAF6F0] text-[#2A2A2A] shadow-2xl focus:outline-none"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E6DDD0] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Badge variant="default">{categoryLabel}</Badge>
            <span className="text-xs font-medium text-[#5C534B]">
              {activeIndex + 1} of {total}
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close gallery lightbox"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#4A3728] transition-colors hover:bg-[#E6DDD0] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          className="relative flex flex-1 items-center justify-center bg-[#2A2A2A] p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <img
            src={currentItem.imageUrl}
            alt={currentItem.altText}
            className="max-h-[62vh] w-auto max-w-full rounded object-contain"
          />

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#D5C8B6]/40 bg-[#FAF6F0]/90 text-[#4A3728] shadow transition-colors hover:bg-[#FAF6F0] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#D5C8B6]/40 bg-[#FAF6F0]/90 text-[#4A3728] shadow transition-colors hover:bg-[#FAF6F0] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E6DDD0] bg-[#FAF6F0] px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="space-y-1">
            <h2
              id="gallery-lightbox-title"
              className="font-serif text-xl font-semibold text-[#4A3728]"
            >
              {currentItem.title}
            </h2>
            <p
              id="gallery-lightbox-caption"
              className="text-sm leading-relaxed text-[#5C534B]"
            >
              {currentItem.caption || currentItem.altText}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs text-[#5C534B]">
            {currentItem.width && currentItem.height && (
              <span>
                {currentItem.width} × {currentItem.height} px
              </span>
            )}
            <span>Aspect {currentItem.aspectRatio}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
