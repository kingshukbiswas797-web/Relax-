"use client";

import * as React from "react";
import { Image as ImageIcon, Layers, Pencil, Plus, RotateCcw, Save, Star, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  SlotImage,
  useToast,
} from "@/components/ui";
import {
  IMAGE_SLOT_KEYS,
  IMAGE_SLOTS,
  type ImageSlotKey,
} from "@/lib/image-slots";
import { AdminApiError, adminFetch, formatEnumLabel } from "./adminApi";
import type {
  GalleryCategory,
  GalleryImageDTO,
  PaginationMeta,
  SettingsPayloadDTO,
} from "./AdminTypes";
import { ImageUploadField } from "./ImageUploadField";

const GALLERY_CATEGORY_OPTIONS: Array<{ value: GalleryCategory; label: string }> = [
  { value: "FOOD", label: "Food" },
  { value: "BIRYANI", label: "Biryani" },
  { value: "RESTAURANT_INTERIORS", label: "Restaurant Interiors" },
  { value: "AC_DINING", label: "AC Dining" },
  { value: "COTTAGE_SEATING", label: "Cottage Seating" },
  { value: "GARDEN", label: "Garden" },
  { value: "LAWN", label: "Lawn" },
  { value: "ROOMS", label: "Rooms" },
  { value: "EXTERIOR", label: "Exterior" },
];

type SlotDraft = Record<ImageSlotKey, { imageUrl: string; altText: string }>;

function buildDefaultSlotDraft(): SlotDraft {
  const draft = {} as SlotDraft;
  for (const key of IMAGE_SLOT_KEYS) {
    draft[key] = {
      imageUrl: IMAGE_SLOTS[key].defaultUrl,
      altText: `${IMAGE_SLOTS[key].label} — Relax, Tehatta`,
    };
  }
  return draft;
}

export function GallerySlotsManagerPanel() {
  const { showToast } = useToast();

  const [subTab, setSubTab] = React.useState<"slots" | "gallery">("slots");

  // 11-Slot Manager state
  const [slotDraft, setSlotDraft] = React.useState<SlotDraft>(buildDefaultSlotDraft);
  const [slotsLoading, setSlotsLoading] = React.useState(true);
  const [slotsError, setSlotsError] = React.useState<string | null>(null);
  const [savingSlots, setSavingSlots] = React.useState(false);

  // Gallery Photos state
  const [photos, setPhotos] = React.useState<GalleryImageDTO[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 24,
    total: 0,
    totalPages: 1,
  });
  const [filterCategory, setFilterCategory] = React.useState<string>("");
  const [page, setPage] = React.useState(1);
  const [galleryLoading, setGalleryLoading] = React.useState(true);
  const [galleryError, setGalleryError] = React.useState<string | null>(null);

  // Gallery Modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingPhoto, setEditingPhoto] = React.useState<GalleryImageDTO | null>(null);
  const [savingPhoto, setSavingPhoto] = React.useState(false);
  const [photoFormError, setPhotoFormError] = React.useState<string | null>(null);
  const [photoForm, setPhotoForm] = React.useState({
    title: "",
    altText: "",
    caption: "",
    category: "FOOD" as GalleryCategory,
    imageUrl: "",
    storageKey: "",
    aspectRatio: "4:3",
    width: null as number | null,
    height: null as number | null,
    isFeatured: false,
    isActive: true,
    displayOrder: "0",
  });

  const loadSlots = React.useCallback(async () => {
    setSlotsLoading(true);
    setSlotsError(null);
    try {
      const res = await adminFetch<SettingsPayloadDTO>(
        "/api/settings?includeInactive=true"
      );
      const next = buildDefaultSlotDraft();
      for (const key of IMAGE_SLOT_KEYS) {
        const resolved = res.data.imageSlots?.[key];
        if (resolved) {
          next[key] = {
            imageUrl: resolved.imageUrl,
            altText: resolved.altText,
          };
        }
      }
      setSlotDraft(next);
    } catch (err) {
      setSlotsError(
        err instanceof AdminApiError ? err.message : "Failed to load image slots."
      );
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  const loadGallery = React.useCallback(async () => {
    setGalleryLoading(true);
    setGalleryError(null);
    const params = new URLSearchParams({
      includeInactive: "true",
      page: String(page),
      limit: "24",
    });
    if (filterCategory) params.set("category", filterCategory);

    try {
      const res = await adminFetch<GalleryImageDTO[]>(
        `/api/gallery?${params.toString()}`
      );
      setPhotos(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setGalleryError(
        err instanceof AdminApiError ? err.message : "Failed to load gallery images."
      );
    } finally {
      setGalleryLoading(false);
    }
  }, [page, filterCategory]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<SettingsPayloadDTO>(
          "/api/settings?includeInactive=true"
        );
        if (!active) return;
        const next = buildDefaultSlotDraft();
        for (const key of IMAGE_SLOT_KEYS) {
          const resolved = res.data.imageSlots?.[key];
          if (resolved) {
            next[key] = {
              imageUrl: resolved.imageUrl,
              altText: resolved.altText,
            };
          }
        }
        setSlotDraft(next);
        setSlotsError(null);
      } catch (err) {
        if (!active) return;
        setSlotsError(
          err instanceof AdminApiError ? err.message : "Failed to load image slots."
        );
      } finally {
        if (active) setSlotsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams({
        includeInactive: "true",
        page: String(page),
        limit: "24",
      });
      if (filterCategory) params.set("category", filterCategory);

      try {
        const res = await adminFetch<GalleryImageDTO[]>(
          `/api/gallery?${params.toString()}`
        );
        if (!active) return;
        setPhotos(res.data);
        if (res.meta) setMeta(res.meta);
        setGalleryError(null);
      } catch (err) {
        if (!active) return;
        setGalleryError(
          err instanceof AdminApiError ? err.message : "Failed to load gallery images."
        );
      } finally {
        if (active) setGalleryLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, filterCategory]);

  async function saveImageSlots(nextDraft: SlotDraft, successTitle: string) {
    setSavingSlots(true);
    try {
      await adminFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          websiteSettings: [
            {
              key: "images.slots",
              category: "media",
              valueJson: nextDraft,
              isPublic: true,
            },
          ],
        }),
      });
      showToast({ title: successTitle, variant: "success" });
    } catch (err) {
      showToast({
        title: "Failed to save image slots",
        description: err instanceof AdminApiError ? err.message : "Save failed.",
        variant: "error",
      });
    } finally {
      setSavingSlots(false);
    }
  }

  function handleResetSlot(key: ImageSlotKey) {
    setSlotDraft((prev) => ({
      ...prev,
      [key]: {
        imageUrl: IMAGE_SLOTS[key].defaultUrl,
        altText: `${IMAGE_SLOTS[key].label} — Relax, Tehatta`,
      },
    }));
  }

  function openCreatePhoto() {
    setEditingPhoto(null);
    setPhotoFormError(null);
    setPhotoForm({
      title: "",
      altText: "",
      caption: "",
      category: (filterCategory as GalleryCategory) || "FOOD",
      imageUrl: "",
      storageKey: "",
      aspectRatio: "4:3",
      width: null,
      height: null,
      isFeatured: false,
      isActive: true,
      displayOrder: String(meta.total + 1),
    });
    setModalOpen(true);
  }

  function openEditPhoto(photo: GalleryImageDTO) {
    setEditingPhoto(photo);
    setPhotoFormError(null);
    setPhotoForm({
      title: photo.title,
      altText: photo.altText,
      caption: photo.caption ?? "",
      category: photo.category,
      imageUrl: photo.imageUrl,
      storageKey: photo.storageKey ?? "",
      aspectRatio: photo.aspectRatio || "4:3",
      width: photo.width,
      height: photo.height,
      isFeatured: photo.isFeatured,
      isActive: photo.isActive,
      displayOrder: String(photo.displayOrder),
    });
    setModalOpen(true);
  }

  async function handleSavePhoto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhotoFormError(null);

    if (!photoForm.imageUrl.trim()) {
      setPhotoFormError("Upload an image or enter an image URL.");
      return;
    }

    const body = {
      title: photoForm.title.trim(),
      altText: photoForm.altText.trim(),
      caption: photoForm.caption.trim() || null,
      category: photoForm.category,
      imageUrl: photoForm.imageUrl.trim(),
      storageKey: photoForm.storageKey.trim() || null,
      aspectRatio: photoForm.aspectRatio.trim() || "4:3",
      width: photoForm.width,
      height: photoForm.height,
      isFeatured: photoForm.isFeatured,
      isActive: photoForm.isActive,
      displayOrder: Number(photoForm.displayOrder) || 0,
    };

    setSavingPhoto(true);
    try {
      if (editingPhoto) {
        await adminFetch(`/api/gallery/${editingPhoto.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: "Gallery photo updated", variant: "success" });
      } else {
        await adminFetch("/api/gallery", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: "Gallery photo added", variant: "success" });
      }
      setModalOpen(false);
      await loadGallery();
    } catch (err) {
      setPhotoFormError(
        err instanceof AdminApiError ? err.message : "Failed to save gallery photo."
      );
    } finally {
      setSavingPhoto(false);
    }
  }

  async function handleDeletePhoto(photo: GalleryImageDTO) {
    if (!window.confirm(`Delete "${photo.title}" from the gallery?`)) return;
    try {
      await adminFetch(`/api/gallery/${photo.id}`, { method: "DELETE" });
      showToast({ title: `Deleted ${photo.title}`, variant: "success" });
      await loadGallery();
    } catch (err) {
      showToast({
        title: "Delete failed",
        description: err instanceof AdminApiError ? err.message : "Delete failed.",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Gallery &amp; Centralized 11-Slot Image Manager
          </h2>
          <p className="text-sm text-[#5C534B]">
            Swap homepage/section hero visuals across 11 locked aspect-ratio slots or manage the 9-category gallery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-1">
            <button
              type="button"
              onClick={() => setSubTab("slots")}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                subTab === "slots"
                  ? "bg-[#4A3728] text-[#FAF6F0]"
                  : "text-[#4A3728] hover:bg-[#E6DDD0]"
              }`}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              11 Image Slots
            </button>
            <button
              type="button"
              onClick={() => setSubTab("gallery")}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                subTab === "gallery"
                  ? "bg-[#4A3728] text-[#FAF6F0]"
                  : "text-[#4A3728] hover:bg-[#E6DDD0]"
              }`}
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              Gallery ({meta.total})
            </button>
          </div>

          {subTab === "slots" ? (
            <Button
              variant="primary"
              isLoading={savingSlots}
              onClick={() => void saveImageSlots(slotDraft, "Saved all 11 image slots")}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save All Slots
            </Button>
          ) : (
            <Button variant="primary" onClick={openCreatePhoto}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Gallery Photo
            </Button>
          )}
        </div>
      </div>

      {subTab === "slots" && (
        <>
          {slotsError && (
            <ErrorState
              description={slotsError}
              action={
                <Button variant="outline" onClick={() => void loadSlots()}>
                  Retry
                </Button>
              }
            />
          )}

          {slotsLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-56 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {IMAGE_SLOT_KEYS.map((key) => {
                const def = IMAGE_SLOTS[key];
                const entry = slotDraft[key];
                const isPlaceholder = entry.imageUrl.startsWith("/placeholders/");

                return (
                  <Card key={key} elevated>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg">{def.label}</CardTitle>
                          <p className="text-xs text-[#5C534B]">
                            Slot key: <code>{key}</code> · Usage: {def.usage}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline">{def.aspectRatio}</Badge>
                          <Badge variant={isPlaceholder ? "default" : "sage"}>
                            {isPlaceholder ? "Placeholder" : "Custom Photo"}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <ImageUploadField
                        label="Slot Image"
                        slotKey={key}
                        aspectRatio={def.aspectRatio}
                        value={entry.imageUrl}
                        allowClear={false}
                        onChange={(url) => {
                          const next: SlotDraft = {
                            ...slotDraft,
                            [key]: {
                              ...slotDraft[key],
                              imageUrl: url || def.defaultUrl,
                            },
                          };
                          setSlotDraft(next);
                        }}
                      />

                      <Input
                        label="Accessible Alt Text"
                        value={entry.altText}
                        onChange={(e) =>
                          setSlotDraft((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], altText: e.target.value },
                          }))
                        }
                      />

                      <div className="flex flex-wrap justify-between gap-2 pt-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResetSlot(key)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Reset Placeholder
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          isLoading={savingSlots}
                          onClick={() =>
                            void saveImageSlots(slotDraft, `Saved "${def.label}" slot`)
                          }
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          Save Slot
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {subTab === "gallery" && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Select
              label="Filter by Gallery Category"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "", label: "All 9 categories" },
                ...GALLERY_CATEGORY_OPTIONS,
              ]}
              wrapperClassName="w-full sm:w-64"
            />
          </div>

          {galleryError && (
            <ErrorState
              description={galleryError}
              action={
                <Button variant="outline" onClick={() => void loadGallery()}>
                  Retry
                </Button>
              }
            />
          )}

          {galleryLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-64 w-full rounded-lg" />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <EmptyState
              title="No gallery photos in this category"
              description="Upload a photo to showcase Relax spaces and dishes."
              action={
                <Button variant="primary" onClick={openCreatePhoto}>
                  Add Gallery Photo
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <Card key={photo.id} elevated className="overflow-hidden">
                  <SlotImage
                    src={photo.imageUrl}
                    alt={photo.altText}
                    aspectRatio={
                      photo.aspectRatio === "16:10" ||
                      photo.aspectRatio === "16:9" ||
                      photo.aspectRatio === "1:1"
                        ? photo.aspectRatio
                        : "4:3"
                    }
                  />
                  <CardContent className="space-y-2.5 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#4A3728]">
                          {photo.title}
                        </h3>
                        <p className="text-xs text-[#5C534B]">
                          {formatEnumLabel(photo.category)} · Order {photo.displayOrder}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={photo.isActive ? "sage" : "cancelled"}>
                          {photo.isActive ? "Active" : "Hidden"}
                        </Badge>
                        {photo.isFeatured && (
                          <Badge variant="mocha">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Featured
                          </Badge>
                        )}
                      </div>
                    </div>

                    {photo.caption && (
                      <p className="line-clamp-2 text-xs text-[#5C534B]">
                        {photo.caption}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditPhoto(photo)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDeletePhoto(photo)}
                        className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Gallery Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPhoto ? `Edit Photo: ${editingPhoto.title}` : "Add Gallery Photo"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSavePhoto} className="space-y-4">
          {photoFormError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {photoFormError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Photo Title"
              required
              value={photoForm.title}
              onChange={(e) =>
                setPhotoForm((f) => ({ ...f, title: e.target.value }))
              }
            />
            <Select
              label="Gallery Category"
              value={photoForm.category}
              onChange={(e) =>
                setPhotoForm((f) => ({
                  ...f,
                  category: e.target.value as GalleryCategory,
                }))
              }
              options={GALLERY_CATEGORY_OPTIONS}
            />
          </div>

          <Input
            label="Accessible Alt Text"
            required
            value={photoForm.altText}
            onChange={(e) =>
              setPhotoForm((f) => ({ ...f, altText: e.target.value }))
            }
          />

          <Input
            label="Caption (optional)"
            value={photoForm.caption}
            onChange={(e) =>
              setPhotoForm((f) => ({ ...f, caption: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Aspect Ratio"
              value={photoForm.aspectRatio}
              onChange={(e) =>
                setPhotoForm((f) => ({ ...f, aspectRatio: e.target.value }))
              }
              options={[
                { value: "4:3", label: "4:3 (Standard)" },
                { value: "16:10", label: "16:10 (Wide Outdoor)" },
                { value: "16:9", label: "16:9 (Widescreen)" },
                { value: "1:1", label: "1:1 (Square)" },
              ]}
            />
            <Input
              type="number"
              min="0"
              label="Display Order"
              value={photoForm.displayOrder}
              onChange={(e) =>
                setPhotoForm((f) => ({ ...f, displayOrder: e.target.value }))
              }
            />
          </div>

          <ImageUploadField
            label="Gallery Image"
            slotKey="gallery"
            required
            allowClear={false}
            value={photoForm.imageUrl}
            onChange={(url, uploadMeta) =>
              setPhotoForm((f) => ({
                ...f,
                imageUrl: url,
                ...(uploadMeta
                  ? {
                      storageKey: uploadMeta.storageKey,
                      width: uploadMeta.width,
                      height: uploadMeta.height,
                    }
                  : {}),
              }))
            }
          />

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={photoForm.isActive}
                onChange={(e) =>
                  setPhotoForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Visible on public gallery
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={photoForm.isFeatured}
                onChange={(e) =>
                  setPhotoForm((f) => ({ ...f, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Featured highlight
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6DDD0] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={savingPhoto}>
              {editingPhoto ? "Save Photo" : "Add Photo"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
