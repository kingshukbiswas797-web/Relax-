"use client";

import * as React from "react";
import type { PromotionType } from "@prisma/client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createPromotionAction,
  deletePromotionAction,
  updatePromotionAction,
} from "@/app/admin/actions";
import type { AdminPromotionRow } from "@/components/admin/AdminTypes";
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
  Textarea,
  useToast,
} from "@/components/ui";

export interface PromotionsManagerPanelProps {
  promotions: AdminPromotionRow[];
  onUpsertPromotion: (row: AdminPromotionRow) => void;
  onDeletePromotion: (id: string) => void;
}

const PROMO_TYPE_OPTIONS = [
  { value: "DINING", label: "Dining" },
  { value: "ACCOMMODATION", label: "Accommodation" },
  { value: "SEASONAL", label: "Seasonal" },
  { value: "EVENT", label: "Event / Gathering" },
];

export function PromotionsManagerPanel({
  promotions,
  onUpsertPromotion,
  onDeletePromotion,
}: PromotionsManagerPanelProps) {
  const { pushToast } = useToast();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    title: "",
    badgeText: "",
    summary: "",
    description: "",
    promoType: "DINING" as PromotionType,
    promoCode: "",
    discountLabel: "",
    imageUrl: "",
    imageAlt: "",
    startsAt: "",
    endsAt: "",
    isActive: true,
    isFeatured: false,
    displayOrder: "0",
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      badgeText: "",
      summary: "",
      description: "",
      promoType: "DINING",
      promoCode: "",
      discountLabel: "",
      imageUrl: "",
      imageAlt: "",
      startsAt: "",
      endsAt: "",
      isActive: true,
      isFeatured: false,
      displayOrder: String(promotions.length + 1),
    });
    setModalOpen(true);
  };

  const openEdit = (promo: AdminPromotionRow) => {
    setEditingId(promo.id);
    setForm({
      title: promo.title,
      badgeText: promo.badgeText ?? "",
      summary: promo.summary,
      description: promo.description ?? "",
      promoType: promo.promoType,
      promoCode: promo.promoCode ?? "",
      discountLabel: promo.discountLabel ?? "",
      imageUrl: promo.imageUrl ?? "",
      imageAlt: promo.imageAlt ?? "",
      startsAt: promo.startsAt ? promo.startsAt.slice(0, 10) : "",
      endsAt: promo.endsAt ? promo.endsAt.slice(0, 10) : "",
      isActive: promo.isActive,
      isFeatured: promo.isFeatured,
      displayOrder: String(promo.displayOrder),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        badgeText: form.badgeText || null,
        summary: form.summary,
        description: form.description || null,
        promoType: form.promoType,
        promoCode: form.promoCode || null,
        discountLabel: form.discountLabel || null,
        imageUrl: form.imageUrl.trim() || null,
        imageAlt: form.imageAlt.trim() || null,
        startsAt: form.startsAt ? `${form.startsAt}T00:00:00.000Z` : null,
        endsAt: form.endsAt ? `${form.endsAt}T23:59:59.000Z` : null,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        displayOrder: Number.parseInt(form.displayOrder || "0", 10) || 0,
      };

      const res = editingId
        ? await updatePromotionAction(editingId, payload)
        : await createPromotionAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save promotion",
          description: res.error.message,
        });
        return;
      }

      onUpsertPromotion(res.data);
      setModalOpen(false);
      pushToast({
        tone: "success",
        title: editingId ? "Promotion updated" : "Promotion created",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (promo: AdminPromotionRow) => {
    setBusyId(promo.id);
    try {
      const res = await deletePromotionAction(promo.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeletePromotion(promo.id);
      pushToast({ tone: "success", title: `Deleted "${promo.title}"` });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-2xl text-[#4A3728]">
              Seasonal Offers &amp; Promotions
            </CardTitle>
            <CardDescription>
              Active promotions within their configured date window automatically
              appear in the homepage offers band; when none are active, the
              section stays cleanly hidden.
            </CardDescription>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={openCreate}
          >
            Add Promotion
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {promotions.length === 0 ? (
            <EmptyState
              title="No promotions configured"
              description="Add a dining, stay, or seasonal gathering offer whenever Relax is running a promotion."
              actionLabel="Add Promotion"
              onAction={openCreate}
            />
          ) : (
            promotions.map((promo) => (
              <div
                key={promo.id}
                className="flex flex-col gap-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl font-semibold text-[#4A3728]">
                      {promo.title}
                    </span>
                    <Badge variant="oat">{promo.promoType}</Badge>
                    <Badge variant={promo.isActive ? "sage" : "outline"}>
                      {promo.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {promo.badgeText ? (
                      <Badge variant="rust">{promo.badgeText}</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-[#2A2A2A]/85">{promo.summary}</p>
                  <p className="text-xs text-[#2A2A2A]/75">
                    {promo.discountLabel ? `Offer: ${promo.discountLabel} • ` : ""}
                    {promo.promoCode ? `Code: ${promo.promoCode} • ` : ""}
                    Window:{" "}
                    {promo.startsAt ? promo.startsAt.slice(0, 10) : "Immediate"} →{" "}
                    {promo.endsAt ? promo.endsAt.slice(0, 10) : "Ongoing"}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => openEdit(promo)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={busyId === promo.id}
                    leftIcon={
                      <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                    }
                    onClick={() => handleDelete(promo)}
                    aria-label={`Delete promotion ${promo.title}`}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Promotion" : "Add Promotion"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Promotion Title"
              required
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
            <Select
              label="Promotion Type"
              value={form.promoType}
              options={PROMO_TYPE_OPTIONS}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  promoType: e.target.value as PromotionType,
                }))
              }
            />
          </div>

          <Input
            label="Summary"
            required
            value={form.summary}
            onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
          />

          <Textarea
            label="Details (Optional)"
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Badge Text"
              placeholder="e.g. Weekend Special"
              value={form.badgeText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, badgeText: e.target.value }))
              }
            />
            <Input
              label="Offer Label"
              placeholder="e.g. Complimentary welcome drink"
              value={form.discountLabel}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountLabel: e.target.value }))
              }
            />
            <Input
              label="Promo Code (Optional)"
              value={form.promoCode}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, promoCode: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Starts On (Optional)"
              type="date"
              value={form.startsAt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, startsAt: e.target.value }))
              }
            />
            <Input
              label="Ends On (Optional)"
              type="date"
              value={form.endsAt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, endsAt: e.target.value }))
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
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Active Promotion</span>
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
              <span>Featured</span>
            </label>
          </div>

          <ImageUploadField
            label="Promotion Banner (Optional)"
            value={form.imageUrl}
            alt={form.imageAlt || form.title || "Promotion"}
            slotKey="hero"
            onChange={(nextUrl) =>
              setForm((prev) => ({ ...prev, imageUrl: nextUrl }))
            }
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save Promotion" : "Create Promotion"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
