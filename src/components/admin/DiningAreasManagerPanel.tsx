"use client";

import * as React from "react";
import { Pencil, Plus, Snowflake, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  SlotImage,
  Textarea,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch, formatEnumLabel } from "./adminApi";
import type { DiningAreaDTO, DiningAreaType } from "./AdminTypes";
import { ImageUploadField } from "./ImageUploadField";

const DINING_TYPE_OPTIONS: Array<{ value: DiningAreaType; label: string }> = [
  { value: "AC_DINING", label: "AC Dining" },
  { value: "INDOOR_DINING", label: "Indoor Dining" },
  { value: "COTTAGE_DINING", label: "Cottage Dining" },
  { value: "GARDEN_LAWN", label: "Garden & Lawn" },
];

export function DiningAreasManagerPanel() {
  const { showToast } = useToast();
  const [areas, setAreas] = React.useState<DiningAreaDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DiningAreaDTO | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    areaType: "AC_DINING" as DiningAreaType,
    description: "",
    capacity: "",
    seatingNotes: "",
    featuresText: "",
    imageUrl: "",
    imageSlotKey: "ac_dining",
    isAc: true,
    isActive: true,
    displayOrder: "0",
  });

  const loadAreas = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<DiningAreaDTO[]>(
        "/api/dining-areas?includeInactive=true"
      );
      setAreas(res.data);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load dining areas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<DiningAreaDTO[]>(
          "/api/dining-areas?includeInactive=true"
        );
        if (!active) return;
        setAreas(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load dining areas."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    setFormError(null);
    setForm({
      name: "",
      areaType: "AC_DINING",
      description: "",
      capacity: "",
      seatingNotes: "",
      featuresText: "",
      imageUrl: "",
      imageSlotKey: "ac_dining",
      isAc: true,
      isActive: true,
      displayOrder: String(areas.length + 1),
    });
    setModalOpen(true);
  }

  function openEdit(area: DiningAreaDTO) {
    setEditing(area);
    setFormError(null);
    setForm({
      name: area.name,
      areaType: area.areaType,
      description: area.description,
      capacity: area.capacity !== null ? String(area.capacity) : "",
      seatingNotes: area.seatingNotes ?? "",
      featuresText: area.features.join(", "),
      imageUrl: area.imageUrl ?? "",
      imageSlotKey: area.imageSlotKey ?? "ac_dining",
      isAc: area.isAc,
      isActive: area.isActive,
      displayOrder: String(area.displayOrder),
    });
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsedCapacity =
      form.capacity.trim() === "" ? null : Number(form.capacity.trim());
    if (
      parsedCapacity !== null &&
      (!Number.isInteger(parsedCapacity) || parsedCapacity < 1)
    ) {
      setFormError("Capacity must be blank or a positive whole number.");
      return;
    }

    const features = form.featuresText
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);

    const body = {
      name: form.name.trim(),
      areaType: form.areaType,
      description: form.description.trim(),
      capacity: parsedCapacity,
      seatingNotes: form.seatingNotes.trim() || null,
      features,
      imageUrl: form.imageUrl.trim() || null,
      imageSlotKey: form.imageSlotKey.trim() || null,
      isAc: form.isAc,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder) || 0,
    };

    setSaving(true);
    try {
      if (editing) {
        await adminFetch(`/api/dining-areas/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: `Updated ${body.name}`, variant: "success" });
      } else {
        await adminFetch("/api/dining-areas", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: `Created ${body.name}`, variant: "success" });
      }
      setModalOpen(false);
      await loadAreas();
    } catch (err) {
      setFormError(
        err instanceof AdminApiError ? err.message : "Failed to save dining area."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(area: DiningAreaDTO) {
    if (!window.confirm(`Delete dining area "${area.name}"?`)) return;
    try {
      await adminFetch(`/api/dining-areas/${area.id}`, { method: "DELETE" });
      showToast({ title: `Deleted ${area.name}`, variant: "success" });
      await loadAreas();
    } catch (err) {
      showToast({
        title: "Delete failed",
        description: err instanceof AdminApiError ? err.message : "Unable to delete.",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Dining Areas
          </h2>
          <p className="text-sm text-[#5C534B]">
            Configure AC Dining 1 &amp; 2, Indoor Dining 3, Cottage Dining, and Garden &amp; Lawn.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Dining Area
        </Button>
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadAreas()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      ) : areas.length === 0 ? (
        <EmptyState
          title="No dining areas configured"
          description="Add your dining spaces so guests can select them when reserving tables."
          action={
            <Button variant="primary" onClick={openCreate}>
              Add Dining Area
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {areas.map((area) => (
            <Card key={area.id} elevated>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row">
                <div className="w-full shrink-0 overflow-hidden rounded-md border border-[#D5C8B6] sm:w-36">
                  <SlotImage
                    slotKey="ac_dining"
                    src={area.imageUrl}
                    alt={area.name}
                    aspectRatio="4:3"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                        {area.name}
                      </h3>
                      <p className="text-xs text-[#5C534B]">
                        {formatEnumLabel(area.areaType)} · Order {area.displayOrder}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={area.isActive ? "sage" : "cancelled"}>
                        {area.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {area.isAc && (
                        <Badge variant="mocha">
                          <Snowflake className="h-3 w-3" aria-hidden="true" />
                          AC
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p className="line-clamp-2 text-sm text-[#2A2A2A]">
                    {area.description}
                  </p>

                  <p className="text-xs text-[#5C534B]">
                    Capacity:{" "}
                    <strong className="text-[#4A3728]">
                      {area.capacity !== null ? `${area.capacity} guests` : "Not set"}
                    </strong>
                    {area.seatingNotes ? ` · ${area.seatingNotes}` : ""}
                  </p>

                  {area.features.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {area.features.map((feat) => (
                        <Badge key={feat} variant="outline">
                          {feat}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(area)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(area)}
                      className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Dining Area: ${editing.name}` : "Add Dining Area"}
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
              label="Area Name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Select
              label="Area Type"
              value={form.areaType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  areaType: e.target.value as DiningAreaType,
                }))
              }
              options={DINING_TYPE_OPTIONS}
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

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              type="number"
              min="1"
              label="Capacity (optional)"
              placeholder="Leave blank if unset"
              value={form.capacity}
              onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
            />
            <Input
              label="Seating Notes (optional)"
              value={form.seatingNotes}
              onChange={(e) =>
                setForm((f) => ({ ...f, seatingNotes: e.target.value }))
              }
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

          <Input
            label="Features (comma-separated)"
            placeholder="Air-Conditioned, Family Seating, Full Table Service"
            value={form.featuresText}
            onChange={(e) =>
              setForm((f) => ({ ...f, featuresText: e.target.value }))
            }
          />

          <ImageUploadField
            label="Dining Area Photo"
            slotKey="ac_dining"
            value={form.imageUrl}
            onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          />

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isAc}
                onChange={(e) => setForm((f) => ({ ...f, isAc: e.target.checked }))}
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Air-conditioned space
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Active on public site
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
              {editing ? "Save Changes" : "Create Dining Area"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
