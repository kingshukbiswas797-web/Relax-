"use client";

import * as React from "react";
import type { GalleryCategory, StorageProvider } from "@prisma/client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createGalleryImageAction,
  deleteGalleryImageAction,
  saveSettingsAction,
  updateGalleryImageAction,
} from "@/app/admin/actions";
import type {
  AdminGalleryImageRow,
  AdminSettingsSnapshot,
} from "@/components/admin/AdminTypes";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SlotImage,
  useToast,
} from "@/components/ui";
import { IMAGE_SLOT_LIST } from "@/lib/image-slots";
import type { ImageSlotOverridesMap } from "@/components/sections/public-types";

export interface GallerySlotsManagerPanelProps {
  galleryImages: AdminGalleryImageRow[];
  imageSlotOverrides: ImageSlotOverridesMap;
  onUpsertGalleryImage: (row: AdminGalleryImageRow) => void;
  onDeleteGalleryImage: (id: string) => void;
  onSettingsUpdated: (next: AdminSettingsSnapshot) => void;
}

const GALLERY_CATEGORY_OPTIONS: { value: GalleryCategory; label: string }[] = [
  { value: "EXTERIOR", label: "Exterior" },
  { value: "INTERIORS", label: "Interiors" },
  { value: "AC_DINING", label: "AC Dining" },
  { value: "COTTAGE_DINING", label: "Cottage Dining" },
  { value: "GARDEN_LAWN", label: "Garden & Lawn" },
  { value: "SIGNATURE_DISHES", label: "Signature Dishes" },
  { value: "GUEST_ROOMS", label: "Guest Rooms" },
  { value: "BAR_SOCIAL", label: "Bar & Social" },
  { value: "EVENTS_AMBIENCE", label: "Events & Ambience" },
];

const ASPECT_RATIO_OPTIONS = [
  { value: "4:3", label: "4:3 Standard Landscape" },
  { value: "16:9", label: "16:9 Wide Banner" },
  { value: "3:2", label: "3:2 Editorial Photo" },
  { value: "1:1", label: "1:1 Square" },
];

export function GallerySlotsManagerPanel({
  galleryImages,
  imageSlotOverrides,
  onUpsertGalleryImage,
  onDeleteGalleryImage,
  onSettingsUpdated,
}: GallerySlotsManagerPanelProps) {
  const { pushToast } = useToast();

  const [subTab, setSubTab] = React.useState<"gallery" | "slots">("gallery");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    title: "",
    caption: "",
    altText: "",
    category: "INTERIORS" as GalleryCategory,
    slotKey: "",
    imageUrl: "/placeholders/interiors.svg",
    storageProvider: "PLACEHOLDER" as StorageProvider,
    storageKey: null as string | null,
    aspectRatio: "4:3",
    isFeatured: false,
    isPublished: true,
    displayOrder: "0",
  });

  // Centralized image_slots state
  const [slotsDraft, setSlotsDraft] = React.useState<ImageSlotOverridesMap>(
    imageSlotOverrides
  );
  const [savingSlots, setSavingSlots] = React.useState(false);

  const filteredGallery = React.useMemo(() => {
    if (categoryFilter === "ALL") return galleryImages;
    return galleryImages.filter((img) => img.category === categoryFilter);
  }, [galleryImages, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      caption: "",
      altText: "",
      category: "INTERIORS",
      slotKey: "",
      imageUrl: "/placeholders/interiors.svg",
      storageProvider: "PLACEHOLDER",
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: false,
      isPublished: true,
      displayOrder: String(galleryImages.length + 1),
    });
    setModalOpen(true);
  };

  const openEdit = (img: AdminGalleryImageRow) => {
    setEditingId(img.id);
    setForm({
      title: img.title,
      caption: img.caption ?? "",
      altText: img.altText,
      category: img.category,
      slotKey: img.slotKey ?? "",
      imageUrl: img.imageUrl,
      storageProvider: img.storageProvider,
      storageKey: img.storageKey,
      aspectRatio: img.aspectRatio || "4:3",
      isFeatured: img.isFeatured,
      isPublished: img.isPublished,
      displayOrder: String(img.displayOrder),
    });
    setModalOpen(true);
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        caption: form.caption || null,
        altText: form.altText || form.title,
        category: form.category,
        slotKey: form.slotKey.trim() || null,
        imageUrl: form.imageUrl.trim(),
        storageProvider: form.storageProvider,
        storageKey: form.storageKey,
        aspectRatio: form.aspectRatio,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        displayOrder: Number.parseInt(form.displayOrder || "0", 10) || 0,
      };

      const res = editingId
        ? await updateGalleryImageAction(editingId, payload)
        : await createGalleryImageAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save gallery image",
          description: res.error.message,
        });
        return;
      }

      onUpsertGalleryImage(res.data);
      setModalOpen(false);
      pushToast({
        tone: "success",
        title: editingId ? "Gallery image updated" : "Gallery image added",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGallery = async (img: AdminGalleryImageRow) => {
    setBusyId(img.id);
    try {
      const res = await deleteGalleryImageAction(img.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeleteGalleryImage(img.id);
      pushToast({ tone: "success", title: `Removed "${img.title}"` });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSlots(true);
    try {
      const cleaned: Record<string, { url?: string | null; alt?: string | null }> = {};
      for (const def of IMAGE_SLOT_LIST) {
        const entry = slotsDraft[def.key];
        const url = entry?.url?.trim() || null;
        const alt = entry?.alt?.trim() || null;
        if (url || alt) {
          cleaned[def.key] = { url, alt };
        }
      }

      const res = await saveSettingsAction({
        websiteSettings: [{ key: "image_slots", value: cleaned }],
      });
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Failed to save image slots",
          description: res.error.message,
        });
        return;
      }

      setSlotsDraft(res.data.imageSlotOverrides);
      onSettingsUpdated(res.data);
      pushToast({
        tone: "success",
        title: "Page image slots saved",
        description: "Updated centralized photography across public pages.",
      });
    } finally {
      setSavingSlots(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl text-[#4A3728]">
                Gallery &amp; Centralized Image Slots
              </CardTitle>
              <CardDescription>
                Upload photography locally (or Cloudinary when configured) and
                assign photos to the 9 gallery categories or specific page slots.
              </CardDescription>
            </div>
            {subTab === "gallery" ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                onClick={openCreate}
              >
                Add Gallery Photo
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={subTab === "gallery" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("gallery")}
            >
              Gallery Photos ({galleryImages.length})
            </Button>
            <Button
              variant={subTab === "slots" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("slots")}
            >
              Website Image Slots ({IMAGE_SLOT_LIST.length})
            </Button>
          </div>

          {subTab === "gallery" ? (
            <div className="max-w-xs">
              <Select
                aria-label="Filter gallery by category"
                value={categoryFilter}
                options={[
                  { value: "ALL", label: "All 9 Categories" },
                  ...GALLERY_CATEGORY_OPTIONS,
                ]}
                onChange={(e) => setCategoryFilter(e.target.value)}
              />
            </div>
          ) : null}
        </CardHeader>

        <CardContent>
          {subTab === "gallery" ? (
            filteredGallery.length === 0 ? (
              <EmptyState
                title="No gallery photos in this category"
                description="Upload a photo or select a Relax placeholder to populate the gallery."
                actionLabel="Add Gallery Photo"
                onAction={openCreate}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredGallery.map((img) => (
                  <div
                    key={img.id}
                    className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70"
                  >
                    <div>
                      <SlotImage
                        src={img.imageUrl}
                        alt={img.altText}
                        aspectRatio={
                          img.aspectRatio === "16:9" ||
                          img.aspectRatio === "3:2" ||
                          img.aspectRatio === "1:1"
                            ? img.aspectRatio
                            : "4:3"
                        }
                        roundedClassName="rounded-none"
                      />
                      <div className="space-y-1.5 p-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="oat">{img.category.replace("_", " ")}</Badge>
                          <Badge variant="outline">{img.storageProvider}</Badge>
                          {img.isFeatured ? <Badge variant="rust">Featured</Badge> : null}
                          {!img.isPublished ? (
                            <Badge variant="outline">Draft</Badge>
                          ) : null}
                        </div>
                        <h4 className="font-serif text-lg font-semibold text-[#4A3728]">
                          {img.title}
                        </h4>
                        {img.caption ? (
                          <p className="line-clamp-2 text-xs text-[#2A2A2A]/80">
                            {img.caption}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-[#4A3728]/10 px-4 py-3">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => openEdit(img)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busyId === img.id}
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                        }
                        onClick={() => handleDeleteGallery(img)}
                        aria-label={`Delete ${img.title}`}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form onSubmit={handleSaveSlots} className="space-y-6">
              <div className="grid gap-5 lg:grid-cols-2">
                {IMAGE_SLOT_LIST.map((def) => {
                  const override = slotsDraft[def.key] ?? {};
                  return (
                    <div
                      key={def.key}
                      className="space-y-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-serif text-lg font-semibold text-[#4A3728]">
                            {def.label}
                          </p>
                          <p className="text-xs text-[#2A2A2A]/70">
                            Section: {def.section} • Key:{" "}
                            <code className="font-mono">{def.key}</code>
                          </p>
                        </div>
                        <Badge variant="oat">{def.aspectRatio}</Badge>
                      </div>

                      <ImageUploadField
                        label="Override Photo"
                        value={override.url ?? ""}
                        alt={override.alt || def.defaultAlt}
                        slotKey={def.key}
                        aspectRatio={def.aspectRatio}
                        hint={`Default: ${def.defaultUrl}`}
                        onChange={(nextUrl) =>
                          setSlotsDraft((prev) => ({
                            ...prev,
                            [def.key]: {
                              ...prev[def.key],
                              url: nextUrl || null,
                            },
                          }))
                        }
                      />

                      <Input
                        label="Custom Alt Text (Optional)"
                        placeholder={def.defaultAlt}
                        value={override.alt ?? ""}
                        onChange={(e) =>
                          setSlotsDraft((prev) => ({
                            ...prev,
                            [def.key]: {
                              ...prev[def.key],
                              alt: e.target.value || null,
                            },
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end border-t border-[#4A3728]/12 pt-4">
                <Button type="submit" variant="primary" size="lg" loading={savingSlots}>
                  Save All Page Image Slots
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Gallery Photo" : "Add Gallery Photo"}
        size="lg"
      >
        <form onSubmit={handleSaveGallery} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Photo Title"
              required
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
            <Select
              label="Gallery Category"
              value={form.category}
              options={GALLERY_CATEGORY_OPTIONS}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  category: e.target.value as GalleryCategory,
                }))
              }
            />
          </div>

          <ImageUploadField
            label="Photo File / Source"
            value={form.imageUrl}
            alt={form.altText || form.title || "Gallery photo"}
            slotKey={form.slotKey || "gallery_interiors"}
            allowClear={false}
            onChange={(nextUrl, meta) =>
              setForm((prev) => ({
                ...prev,
                imageUrl: nextUrl || "/placeholders/gallery.svg",
                storageProvider: meta?.storageProvider ?? prev.storageProvider,
                storageKey: meta?.storageKey ?? null,
              }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Accessible Alt Text"
              required
              value={form.altText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, altText: e.target.value }))
              }
            />
            <Input
              label="Caption (Optional)"
              value={form.caption}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, caption: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Aspect Ratio"
              value={form.aspectRatio}
              options={ASPECT_RATIO_OPTIONS}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, aspectRatio: e.target.value }))
              }
            />
            <Input
              label="Slot Key (Optional)"
              placeholder="gallery_interiors"
              value={form.slotKey}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slotKey: e.target.value }))
              }
            />
            <Input
              label="Display Order"
              type="number"
              min="0"
              value={form.displayOrder}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4">
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Published in Public Gallery</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Featured on Homepage Preview</span>
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save Photo" : "Add Photo"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
