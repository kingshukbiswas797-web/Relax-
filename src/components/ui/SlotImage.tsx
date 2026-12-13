"use client";

import * as React from "react";
import { IMAGE_SLOTS, type ImageSlotKey } from "@/lib/image-slots";

export type SlotAspectRatio = "16:9" | "4:3" | "16:10" | "1:1" | "3:2" | "auto";

export interface SlotImageProps {
  slotKey?: ImageSlotKey;
  src?: string | null;
  alt?: string;
  aspectRatio?: SlotAspectRatio;
  priority?: boolean;
  fallbackSrc?: string;
  objectFit?: "cover" | "contain";
  className?: string;
  imgClassName?: string;
  sizes?: string;
}

const ASPECT_CLASSES: Record<SlotAspectRatio, string> = {
  "16:9": "aspect-video",
  "4:3": "aspect-[4/3]",
  "16:10": "aspect-[16/10]",
  "1:1": "aspect-square",
  "3:2": "aspect-[3/2]",
  auto: "",
};

export function SlotImage({
  slotKey,
  src,
  alt,
  aspectRatio,
  priority = false,
  fallbackSrc,
  objectFit = "cover",
  className = "",
  imgClassName = "",
}: SlotImageProps) {
  const slotDef = slotKey ? IMAGE_SLOTS[slotKey] : undefined;
  const resolvedFallback =
    fallbackSrc || slotDef?.defaultUrl || "/placeholders/gallery.svg";
  const desiredSrc = src && src.trim() ? src.trim() : resolvedFallback;
  const resolvedAlt =
    alt && alt.trim()
      ? alt.trim()
      : slotDef
        ? `${slotDef.label} — Relax, Tehatta`
        : "Relax, Tehatta hospitality visual";

  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const currentSrc = failedSrc === desiredSrc ? resolvedFallback : desiredSrc;

  const effectiveAspect: SlotAspectRatio =
    aspectRatio ?? slotDef?.aspectRatio ?? "4:3";

  return (
    <div
      className={[
        "relative w-full overflow-hidden bg-[#E6DDD0]",
        ASPECT_CLASSES[effectiveAspect],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <img
        src={currentSrc}
        alt={resolvedAlt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => {
          if (desiredSrc !== resolvedFallback && failedSrc !== desiredSrc) {
            setFailedSrc(desiredSrc);
          }
        }}
        className={[
          "h-full w-full",
          objectFit === "contain" ? "object-contain" : "object-cover",
          imgClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      />
    </div>
  );
}
