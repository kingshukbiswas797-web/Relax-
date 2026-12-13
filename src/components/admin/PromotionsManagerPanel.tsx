"use client";

import * as React from "react";
import { Megaphone, Pencil, Plus, Star, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  SlotImage,
  Textarea,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch, formatEnumLabel } from "./adminApi";
import type { PaginationMeta, PromotionDTO, PromotionType } from "./AdminTypes";
import { ImageUploadField } from "./ImageUploadField";

const PROMO_TYPES: Array<{ value: PromotionType; label: string }> = [
  { value: "DINING", label: "Dining" },
  { value: "SEASONAL", label: "Seasonal" },
  { value: "STAY", label: "Stay" },
  { value: "EVENT", label: "Event" },
  { value: "GENERAL", label: "General" },
];

export function PromotionsManagerPanel() {
  const { showToast } = useToast();
  const [items, setItems] = React.useState<PromotionDTO[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PromotionDTO | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    title: "",
    subtitle: "",
    description: "",
    badgeText: "",
    promotionType: "GENERAL" as PromotionType,
    imageUrl: "",
    ctaLabel: "",
    ctaHref: "",
    startsAt: "",
    endsAt: "",
    isActive: true,
    isFeatured: false,
    displayOrder: "0",
  });

  const loadPromotions = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<PromotionDTO[]>(
        `/api/promotions?includeInactive=true&page=${page}&limit=20`
      );
      setItems(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load promotions."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<PromotionDTO[]>(
          `/api/promotions?includeInactive=true&page=${page}&limit=20`
        );
        if (!active) return;
        setItems(res.data);
        if (res.meta) setMeta(res.meta);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load promotions."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page]);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setForm({
      title: "",
      subtitle: "",
      description: "",
      badgeText: "",
      promotionType: "GENERAL",
      imageUrl: "",
      ctaLabel: "",
      ctaHref: "",
      startsAt: "",
      endsAt: "",
      isActive: true,
      isFeatured: false,
      displayOrder: String(items.length + 1),
    });
    setModalOpen(true);
  }

  function openEdit(promo: PromotionDTO) {
    setEditing(promo);
    setFormError(null);
    setForm({
      title: promo.title,
      subtitle: promo.subtitle ?? "",
      description: promo.description,
      badgeText: promo.badgeText ?? "",
      promotionType: promo.promotionType,
      imageUrl: promo.imageUrl ?? "",
      ctaLabel: promo.ctaLabel ?? "",
      ctaHref: promo.ctaHref ?? "",
      startsAt: promo.startsAt ? promo.startsAt.slice(0, 10) : "",
      endsAt: promo.endsAt ? promo.endsAt.slice(0, 10) : "",
      isActive: promo.isActive,
      isFeatured: promo.isFeatured,
      displayOrder: String(promo.displayOrder),
    });
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const body = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim(),
      badgeText: form.badgeText.trim() || null,
      promotionType: form.promotionType,
      imageUrl: form.imageUrl.trim() || null,
      ctaLabel: form.ctaLabel.trim() || null,
      ctaHref: form.ctaHref.trim() || null,
      startsAt: form.startsAt ? `${form.startsAt}T00:00:00.000Z` : null,
      endsAt: form.endsAt ? `${form.endsAt}T23:59:59.000Z` : null,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      displayOrder: Number(form.displayOrder) || 0,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminFetch(`/api/promotions/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: "Promotion updated", variant: "success" });
      } else {
        await adminFetch("/api/promotions", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: "Promotion created", variant: "success" });
      }
      setModalOpen(false);
      await loadPromotions();
    } catch (err) {
      setFormError(
        err instanceof AdminApiError ? err.message : "Failed to save promotion."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(promo: PromotionDTO) {
    if (!window.confirm(`Delete promotion "${promo.title}"?`)) return;
    try {
      await adminFetch(`/api/promotions/${promo.id}`, { method: "DELETE" });
      showToast({ title: `Deleted ${promo.title}`, variant: "success" });
      await loadPromotions();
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
            Promotions &amp; Seasonal Announcements
          </h2>
          <p className="text-sm text-[#5C534B]">
            Publish genuine seasonal dining notices, family gathering highlights, or stay announcements.
          </p>
        </div>

        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Promotion
        </Button>
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadPromotions()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No promotions configured"
          description="Relax ships with zero fabricated offers. Add an authentic announcement whenever ready."
          icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
          action={
            <Button variant="primary" onClick={openCreate}>
              Create First Announcement
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((promo) => (
            <Card key={promo.id} elevated>
              <CardContent className="space-y-3 pt-5">
                <div className="flex gap-4">
                  {promo.imageUrl && (
                    <div className="w-28 shrink-0 overflow-hidden rounded-md border border-[#D5C8B6]">
                      <SlotImage
                        src={promo.imageUrl}
                        alt={promo.title}
                        aspectRatio="4:3"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {formatEnumLabel(promo.promotionType)}
                      </Badge>
                      <Badge variant={promo.isActive ? "sage" : "cancelled"}>
                        {promo.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {promo.isFeatured && (
                        <Badge variant="mocha">
                          <Star className="h-3 w-3" aria-hidden="true" />
                          Featured
                        </Badge>
                      )}
                      {promo.badgeText && (
                        <Badge variant="rust">{promo.badgeText}</Badge>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                      {promo.title}
                    </h3>
                    {promo.subtitle && (
                      <p className="text-xs font-medium text-[#5C534B]">
                        {promo.subtitle}
                      </p>
                    )}
                    <p className="line-clamp-2 text-sm text-[#2A2A2A]">
                      {promo.description}
                    </p>
                    {(promo.startsAt || promo.endsAt) && (
                      <p className="text-xs text-[#5C534B]">
                        Schedule: {promo.startsAt ? promo.startsAt.slice(0, 10) : "Now"} to{" "}
                        {promo.endsAt ? promo.endsAt.slice(0, 10) : "Ongoing"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#E6DDD0] pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(promo)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDelete(promo)}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Promotion: ${editing.title}` : "Add Promotion"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {formError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <Select
              label="Promotion Type"
              value={form.promotionType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  promotionType: e.target.value as PromotionType,
                }))
              }
              options={PROMO_TYPES}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subtitle (optional)"
              value={form.subtitle}
              onChange={(e) =>
                setForm((f) => ({ ...f, subtitle: e.target.value }))
              }
            />
            <Input
              label="Badge Text (optional)"
              placeholder="e.g. Weekend Special"
              value={form.badgeText}
              onChange={(e) =>
                setForm((f) => ({ ...f, badgeText: e.target.value }))
              }
            />
          </div>

          <Textarea
            label="Description"
            required
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            helperText="At least 10 characters."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Button Label (optional)"
              placeholder="Reserve a Table"
              value={form.ctaLabel}
              onChange={(e) =>
                setForm((f) => ({ ...f, ctaLabel: e.target.value }))
              }
            />
            <Input
              label="Button Link (optional)"
              placeholder="/dining#reserve-table"
              value={form.ctaHref}
              onChange={(e) =>
                setForm((f) => ({ ...f, ctaHref: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              type="date"
              label="Starts On (optional)"
              value={form.startsAt}
              onChange={(e) =>
                setForm((f) => ({ ...f, startsAt: e.target.value }))
              }
            />
            <Input
              type="date"
              label="Ends On (optional)"
              value={form.endsAt}
              onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
            />
            <Input
              type="number"
              min="0"
              label="Display Order"
              value={form.displayOrder}
              onChange={(e) =>
                setForm((f) => ({ ...f, displayOrder: e.target.value }))
              }
            />
          </div>

          <ImageUploadField
            label="Promotion Banner Image (optional)"
            slotKey="gallery"
            value={form.imageUrl}
            onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          />

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Active
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Featured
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
            <Button type="submit" variant="primary" isLoading={saving}>
              {editing ? "Save Promotion" : "Create Promotion"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
