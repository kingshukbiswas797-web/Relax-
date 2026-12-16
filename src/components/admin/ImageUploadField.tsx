"use client";

import * as React from "react";
import type { StorageProvider } from "@prisma/client";
import { ImagePlus, RotateCcw, Upload } from "lucide-react";
import { uploadAdminImageAction } from "@/app/admin/actions";
import {
  Button,
  Input,
  Select,
  SlotImage,
  useToast,
  type SlotAspectRatio,
} from "@/components/ui";

export const BUILTIN_PLACEHOLDER_OPTIONS = [
  { value: "", label: "Select a built-in placeholder..." },
  { value: "/placeholders/hero.svg", label: "Hero Landscape (/placeholders/hero.svg)" },
  { value: "/placeholders/exterior.svg", label: "Property Exterior (/placeholders/exterior.svg)" },
  { value: "/placeholders/interiors.svg", label: "Main Interiors (/placeholders/interiors.svg)" },
  { value: "/placeholders/ac_dining.svg", label: "AC Dining Hall (/placeholders/ac_dining.svg)" },
  { value: "/placeholders/cottage_dining.svg", label: "Cottage Dining (/placeholders/cottage_dining.svg)" },
  { value: "/placeholders/garden_lawn.svg", label: "Garden & Lawn (/placeholders/garden_lawn.svg)" },
  { value: "/placeholders/signature_biryani.svg", label: "Signature Biryani (/placeholders/signature_biryani.svg)" },
  { value: "/placeholders/food_categories.svg", label: "Food Categories (/placeholders/food_categories.svg)" },
  { value: "/placeholders/rooms.svg", label: "Guest Rooms (/placeholders/rooms.svg)" },
  { value: "/placeholders/bar_social.svg", label: "Bar & Social Space (/placeholders/bar_social.svg)" },
  { value: "/placeholders/gallery.svg", label: "Events & Gallery (/placeholders/gallery.svg)" },
];

export interface ImageUploadFieldProps {
  label?: string;
  value: string;
  alt?: string;
  slotKey?: string;
  aspectRatio?: SlotAspectRatio;
  hint?: string;
  allowClear?: boolean;
  onChange: (
    nextUrl: string,
    meta?: { storageProvider: StorageProvider; storageKey: string | null }
  ) => void;
}

export function ImageUploadField({
  label = "Image",
  value,
  alt = "Image preview",
  slotKey = "interiors",
  aspectRatio = "4:3",
  hint = "Upload JPEG, PNG, WebP, or AVIF (max 5 MB) or select a Relax placeholder.",
  allowClear = true,
  onChange,
}: ImageUploadFieldProps) {
  const { pushToast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadAdminImageAction(formData);
      if (!result.ok) {
        setUploadError(result.error.message);
        pushToast({
          tone: "error",
          title: "Image upload failed",
          description: result.error.message,
        });
        return;
      }

      onChange(result.data.url, {
        storageProvider: result.data.storageProvider,
        storageKey: result.data.storageKey,
      });
      pushToast({
        tone: "success",
        title: "Image uploaded",
        description: `Stored via ${result.data.storageProvider.toLowerCase()}.`,
      });
    } catch {
      setUploadError("Unable to upload image file right now.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#4A3728]">{label}</span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            className="sr-only"
            aria-label={`Upload file for ${label}`}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={uploading}
            leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? "Uploading..." : "Upload Image"}
          </Button>
          {allowClear && value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() =>
                onChange("", { storageProvider: "PLACEHOLDER", storageKey: null })
              }
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-start">
        <div className="w-full max-w-[180px]">
          {value ? (
            <SlotImage
              slotKey={slotKey}
              src={value}
              alt={alt}
              aspectRatio={aspectRatio}
              roundedClassName="rounded-lg border border-[#4A3728]/15"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#4A3728]/25 bg-[#EDE4D7]/60 px-3 text-center text-xs text-[#4A3728]/70">
              <ImagePlus className="mb-1 h-5 w-5" aria-hidden="true" />
              <span>Using slot default</span>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <Input
            label="Image URL / Path"
            placeholder="/placeholders/interiors.svg or /api/uploads/..."
            value={value}
            onChange={(e) => {
              const next = e.target.value;
              const provider: StorageProvider = next.startsWith("/placeholders/")
                ? "PLACEHOLDER"
                : next.startsWith("https://res.cloudinary.com/")
                ? "CLOUDINARY"
                : "LOCAL";
              onChange(next, { storageProvider: provider, storageKey: null });
            }}
          />

          <Select
            label="Or Pick Existing Placeholder"
            value={
              BUILTIN_PLACEHOLDER_OPTIONS.some((opt) => opt.value === value) ? value : ""
            }
            options={BUILTIN_PLACEHOLDER_OPTIONS}
            onChange={(e) => {
              if (!e.target.value) return;
              onChange(e.target.value, {
                storageProvider: "PLACEHOLDER",
                storageKey: null,
              });
            }}
          />
        </div>
      </div>

      {uploadError ? (
        <p role="alert" className="text-xs font-medium text-[#A44A3F]">
          {uploadError}
        </p>
      ) : (
        <p className="text-xs text-[#2A2A2A]/70">{hint}</p>
      )}
    </div>
  );
}
