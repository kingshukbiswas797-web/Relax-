"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui";
import { GALLERY_CATEGORY_LABELS } from "@/components/forms/form-utils";
import type { PublicGalleryImage } from "@/components/sections/public-types";

export interface GalleryLightboxProps {
  images: PublicGalleryImage[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (nextIndex: number) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function GalleryLightbox({
  images,
  activeIndex,
  onClose,
  onSelectIndex,
}: GalleryLightboxProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const isOpen =
    activeIndex !== null &&
    activeIndex >= 0 &&
    activeIndex < images.length;

  const activeImage = isOpen ? images[activeIndex] : null;
  const total = images.length;

  const goPrev = React.useCallback(() => {
    if (activeIndex === null || total <= 1) return;
    onSelectIndex((activeIndex - 1 + total) % total);
  }, [activeIndex, total, onSelectIndex]);

  const goNext = React.useCallback(() => {
    if (activeIndex === null || total <= 1) return;
    onSelectIndex((activeIndex + 1) % total);
  }, [activeIndex, total, onSelectIndex]);

  const onCloseRef = React.useRef(onClose);
  const goPrevRef = React.useRef(goPrev);
  const goNextRef = React.useRef(goNext);

  React.useEffect(() => {
    onCloseRef.current = onClose;
    goPrevRef.current = goPrev;
    goNextRef.current = goNext;
  });

  React.useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrevRef.current();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNextRef.current();
      } else if (event.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;

        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        if (focusables.length === 1) {
          event.preventDefault();
          focusables[0].focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !container.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !container.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [isOpen]);

  if (!isOpen || !activeImage) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Gallery photo viewer: ${activeImage.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#2A2A2A]/80"
      />

      <div
        ref={dialogRef}
        className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#4A3728]/30 bg-[#F5EFE6] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#4A3728]/15 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Badge variant="oat">
              {GALLERY_CATEGORY_LABELS[activeImage.category]}
            </Badge>
            <span className="truncate text-xs font-medium text-[#2A2A2A]/70">
              {(activeIndex ?? 0) + 1} of {total}
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#4A3728] transition-colors hover:bg-[#4A3728]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#EDE4D7] p-3 sm:p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeImage.imageUrl}
            alt={activeImage.altText || activeImage.title}
            style={{ filter: "none" }}
            className="slot-photo-img max-h-[62vh] w-auto max-w-full rounded-xl object-contain"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-[#4A3728]/15 bg-[#FAF6F0] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 space-y-1">
            <h2 className="font-serif text-xl font-semibold text-[#4A3728] sm:text-2xl">
              {activeImage.title}
            </h2>
            {activeImage.caption ? (
              <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                {activeImage.caption}
              </p>
            ) : null}
          </div>

          {total > 1 ? (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous image"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#4A3728]/25 bg-[#F5EFE6] px-3.5 py-2 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next image"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#4A3728]/25 bg-[#F5EFE6] px-3.5 py-2 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
