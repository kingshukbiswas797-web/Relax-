"use client";

import * as React from "react";
import { Upload, X } from "lucide-react";
import { Button, Input, SlotImage } from "@/components/ui";
import type { ImageSlotKey } from "@/lib/image-slots";
import {
  AdminApiError,
  type UploadedImageResult,
  uploadAdminImage,
} from "./adminApi";

export interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string, uploadMeta?: UploadedImageResult) => void;
  slotKey?: ImageSlotKey;
  aspectRatio?: "16:9" | "4:3" | "16:10" | "1:1";
  helperText?: string;
  required?: boolean;
  allowClear?: boolean;
}

const ACCEPTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_BYTES = 5 * 1024 * 1024;

export function ImageUploadField({
  label,
  value,
  onChange,
  slotKey,
  aspectRatio = "4:3",
  helperText,
  required = false,
  allowClear = true,
}: ImageUploadFieldProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);

    if (file.type && !ACCEPTED_MIME_TYPES.has(file.type)) {
      setUploadError("Please select a JPEG, PNG, WebP, or AVIF image.");
      return;
    }

    if (file.size > MAX_BYTES) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    setIsUploading(true);
    try {
      const result = await uploadAdminImage(file, slotKey);
      onChange(result.url, result);
    } catch (err) {
      const msg =
        err instanceof AdminApiError
          ? err.message
          : "Image upload failed. Please try again.";
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-[#E6DDD0] bg-[#F5EFE6]/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#4A3728]">
          {label}
          {required && (
            <span className="ml-1 text-[#A44A3F]" aria-hidden="true">
              *
            </span>
          )}
        </span>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            className="sr-only"
            aria-label={`Upload image for ${label}`}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isUploading}
            loadingText="Uploading..."
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload Photo
          </Button>
          {allowClear && value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setUploadError(null);
                onChange("");
              }}
              aria-label={`Clear ${label}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[140px_1fr] sm:items-start">
        <div className="overflow-hidden rounded-md border border-[#D5C8B6] bg-[#FAF6F0]">
          <SlotImage
            slotKey={slotKey}
            src={value || undefined}
            alt={label}
            aspectRatio={aspectRatio}
          />
        </div>
        <div className="space-y-2">
          <Input
            label="Image URL or path"
            value={value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder="/placeholders/food_categories.svg or https://..."
            required={required}
            helperText={
              helperText ||
              "Upload JPEG/PNG/WebP/AVIF (max 5 MB) or enter an approved path/URL."
            }
          />
          {uploadError && (
            <p role="alert" className="text-xs font-medium text-[#8B3D33]">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
