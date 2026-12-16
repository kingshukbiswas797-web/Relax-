"use client";

import * as React from "react";
import {
  getImageSlot,
  IMAGE_SLOTS,
  resolveSlotMedia,
  type ImageSlotKey,
  type SlotMediaOverride,
} from "@/lib/image-slots";

export type SlotAspectRatio = "16:9" | "4:3" | "3:2" | "1:1" | "4:5";

const ASPECT_CLASSES: Record<SlotAspectRatio, string> = {
  "16:9": "aspect-video",
  "4:3": "aspect-[4/3]",
  "3:2": "aspect-[3/2]",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
};

export interface SlotImageProps {
  slotKey?: ImageSlotKey | string;
  overrides?: Record<string, SlotMediaOverride | undefined> | null;
  src?: string | null;
  alt?: string | null;
  aspectRatio?: SlotAspectRatio;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  roundedClassName?: string;
}

export function SlotImage({
  slotKey = "interiors",
  overrides,
  src,
  alt,
  aspectRatio,
  priority = false,
  className = "",
  imgClassName = "",
  roundedClassName = "rounded-xl",
}: SlotImageProps) {
  const resolved = resolveSlotMedia(slotKey, overrides, src, alt);
  const slotDef = getImageSlot(slotKey) ?? IMAGE_SLOTS.interiors;
  const fallbackUrl = slotDef.defaultUrl;
  const targetAspect: SlotAspectRatio = aspectRatio ?? resolved.aspectRatio;

  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const currentSrc = failedUrl === resolved.url ? fallbackUrl : resolved.url;

  return (
    <div
      className={[
        "relative w-full overflow-hidden bg-[#EDE4D7]",
        ASPECT_CLASSES[targetAspect],
        roundedClassName,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={currentSrc}
        alt={resolved.alt}
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        style={{ filter: "none" }}
        onError={() => {
          if (currentSrc !== fallbackUrl) {
            setFailedUrl(resolved.url);
          }
        }}
        className={[
          "slot-photo-img block h-full w-full object-cover",
          imgClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      />
    </div>
  );
}
