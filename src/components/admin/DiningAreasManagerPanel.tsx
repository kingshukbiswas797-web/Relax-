"use client";

import * as React from "react";
import type { AdminRole, DiningAreaType } from "@prisma/client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createDiningAreaAction,
  deleteDiningAreaAction,
  updateDiningAreaAction,
} from "@/app/admin/actions";
import type { AdminDiningAreaRow } from "@/components/admin/AdminTypes";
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
  Textarea,
  useToast,
} from "@/components/ui";

export interface DiningAreasManagerPanelProps {
  currentUserRole: AdminRole;
  diningAreas: AdminDiningAreaRow[];
  onUpsertArea: (row: AdminDiningAreaRow) => void;
  onDeleteArea: (id: string) => void;
}

const AREA_TYPE_OPTIONS = [
  { value: "AC_DINING", label: "AC Dining" },
  { value: "INDOOR_DINING", label: "Indoor Dining" },
  { value: "COTTAGE_DINING", label: "Cottage Dining" },
  { value: "GARDEN_LAWN", label: "Garden & Lawn" },
  { value: "BAR_SOCIAL", label: "Bar & Social Space" },
];

export function DiningAreasManagerPanel({
  currentUserRole,
  diningAreas,
  onUpsertArea,
  onDeleteArea,
}: DiningAreasManagerPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    areaType: "AC_DINING" as DiningAreaType,
    shortTagline: "",
    description: "",
    highlightsText: "",
    capacity: "",
    minPartySize: "",
    maxPartySize: "",
    isAirConditioned: false,
    isReservable: true,
    isFeatured: false,
    isActive: true,
    imageUrl: "",
    imageAlt: "",
    slotKey: "interiors",
    displayOrder: "0",
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: "",
      areaType: "AC_DINING",
      shortTagline: "",
      description: "",
      highlightsText: "",
      capacity: "",
      minPartySize: "",
      maxPartySize: "",
      isAirConditioned: false,
      isReservable: true,
      isFeatured: false,
      isActive: true,
      imageUrl: "",
      imageAlt: "",
      slotKey: "interiors",
      displayOrder: String(diningAreas.length + 1),
    });
    setModalOpen(true);
  };

  const openEdit = (area: AdminDiningAreaRow) => {
    setEditingId(area.id);
    setForm({
      name: area.name,
      areaType: area.areaType,
      shortTagline: area.shortTagline ?? "",
      description: area.description ?? "",
      highlightsText: area.highlights.join(", "),
      capacity: area.capacity !== null ? String(area.capacity) : "",
      minPartySize: area.minPartySize !== null ? String(area.minPartySize) : "",
      maxPartySize: area.maxPartySize !== null ? String(area.maxPartySize) : "",
      isAirConditioned: area.isAirConditioned,
      isReservable: area.isReservable,
      isFeatured: area.isFeatured,
      isActive: area.isActive,
      imageUrl: area.imageUrl ?? "",
      imageAlt: area.imageAlt ?? "",
      slotKey: area.slotKey ?? "interiors",
      displayOrder: String(area.displayOrder),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parseNullableInt = (v: string) =>
        v.trim() ? Number.parseInt(v.trim(), 10) : null;

      const payload = {
        name: form.name,
        areaType: form.areaType,
        shortTagline: form.shortTagline || null,
        description: form.description || null,
        highlights: form.highlightsText
          .split(",")
          .map((h) => h.trim())
          .filter(Boolean),
        capacity: parseNullableInt(form.capacity),
        minPartySize: parseNullableInt(form.minPartySize),
        maxPartySize: parseNullableInt(form.maxPartySize),
        isAirConditioned: form.isAirConditioned,
        isReservable: form.isReservable,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        imageUrl: form.imageUrl.trim() || null,
        imageAlt: form.imageAlt.trim() || null,
        slotKey: form.slotKey.trim() || null,
        displayOrder: Number.parseInt(form.displayOrder || "0", 10) || 0,
      };

      const res = editingId
        ? await updateDiningAreaAction(editingId, payload)
        : await createDiningAreaAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save dining space",
          description: res.error.message,
        });
        return;
      }

      onUpsertArea(res.data);
      setModalOpen(false);
      pushToast({
        tone: "success",
        title: editingId ? "Dining space updated" : "Dining space added",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (area: AdminDiningAreaRow) => {
    if (!isAdmin) return;
    setBusyId(area.id);
    try {
      const res = await deleteDiningAreaAction(area.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeleteArea(area.id);
      pushToast({ tone: "success", title: `Deleted "${area.name}"` });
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
              Dining Experiences &amp; Social Lounge
            </CardTitle>
            <CardDescription>
              Manage AC Dining 1 &amp; 2, Indoor Dining 3, Cottage Dining, Garden
              &amp; Lawn, and Bar &amp; Social Space descriptions and seating bounds.
            </CardDescription>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={openCreate}
          >
            Add Dining Space
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {diningAreas.length === 0 ? (
            <EmptyState
              title="No dining areas configured"
              description="Add dining spaces or lounge details to showcase on the Dining and Bar & Social pages."
              actionLabel="Add Dining Space"
              onAction={openCreate}
            />
          ) : (
            diningAreas.map((area) => (
              <div
                key={area.id}
                className="flex flex-col gap-4 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 gap-3.5">
                  <div className="hidden w-24 shrink-0 sm:block">
                    <SlotImage
                      slotKey={area.slotKey || "interiors"}
                      src={area.imageUrl}
                      alt={area.imageAlt || area.name}
                      aspectRatio="4:3"
                      roundedClassName="rounded-lg"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-xl font-semibold text-[#4A3728]">
                        {area.name}
                      </span>
                      <Badge variant="oat">{area.areaType.replace("_", " ")}</Badge>
                      {area.isAirConditioned ? <Badge variant="sage">AC</Badge> : null}
                      {area.isReservable ? (
                        <Badge variant="mocha">Reservable</Badge>
                      ) : (
                        <Badge variant="outline">Walk-in / Lounge</Badge>
                      )}
                      {!area.isActive ? <Badge variant="outline">Inactive</Badge> : null}
                    </div>
                    {area.shortTagline ? (
                      <p className="text-sm font-medium text-[#4A3728]/90">
                        {area.shortTagline}
                      </p>
                    ) : null}
                    {area.description ? (
                      <p className="line-clamp-2 text-xs text-[#2A2A2A]/80">
                        {area.description}
                      </p>
                    ) : null}
                    <p className="text-xs text-[#2A2A2A]/75">
                      <strong>Capacity:</strong>{" "}
                      {area.capacity !== null ? `${area.capacity} guests` : "Unset"}
                      {" • "}
                      <strong>Party bounds:</strong>{" "}
                      {area.minPartySize ?? "—"} to {area.maxPartySize ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => openEdit(area)}
                  >
                    Edit
                  </Button>
                  {isAdmin ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busyId === area.id}
                      leftIcon={
                        <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                      }
                      onClick={() => handleDelete(area)}
                      aria-label={`Delete ${area.name}`}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Dining Space" : "Add Dining Space"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Space Name"
              required
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <Select
              label="Space Type"
              value={form.areaType}
              options={AREA_TYPE_OPTIONS}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  areaType: e.target.value as DiningAreaType,
                }))
              }
            />
          </div>

          <Input
            label="Short Tagline"
            value={form.shortTagline}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, shortTagline: e.target.value }))
            }
          />

          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          <Input
            label="Highlights (comma-separated)"
            placeholder="Family seating, Air-conditioned comfort"
            value={form.highlightsText}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, highlightsText: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Capacity (Optional)"
              type="number"
              min="1"
              value={form.capacity}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, capacity: e.target.value }))
              }
            />
            <Input
              label="Min Party Size"
              type="number"
              min="1"
              value={form.minPartySize}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, minPartySize: e.target.value }))
              }
            />
            <Input
              label="Max Party Size"
              type="number"
              min="1"
              value={form.maxPartySize}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, maxPartySize: e.target.value }))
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

          <div className="grid gap-3 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={form.isAirConditioned}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isAirConditioned: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Air-Conditioned</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={form.isReservable}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isReservable: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Accepts Table Enquiries</span>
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
              <span>Featured on Homepage</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Active Space</span>
            </label>
          </div>

          <ImageUploadField
            label="Space Photo"
            value={form.imageUrl}
            alt={form.imageAlt || form.name || "Dining space"}
            slotKey={form.slotKey || "interiors"}
            onChange={(nextUrl) =>
              setForm((prev) => ({ ...prev, imageUrl: nextUrl }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Image Alt Text"
              value={form.imageAlt}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, imageAlt: e.target.value }))
              }
            />
            <Input
              label="Fallback Slot Key"
              value={form.slotKey}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slotKey: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save Changes" : "Create Dining Space"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
