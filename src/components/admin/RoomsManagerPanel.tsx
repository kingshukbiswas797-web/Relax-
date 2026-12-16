"use client";

import * as React from "react";
import type { AdminRole, AvailabilityStatus } from "@prisma/client";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createRoomAction,
  deleteRoomAction,
  updateRoomAction,
  upsertRoomAvailabilityAction,
} from "@/app/admin/actions";
import type {
  AdminRoomAvailabilityRow,
  AdminRoomRow,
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
  Textarea,
  useToast,
} from "@/components/ui";

export interface RoomsManagerPanelProps {
  currentUserRole: AdminRole;
  rooms: AdminRoomRow[];
  onUpsertRoom: (row: AdminRoomRow) => void;
  onDeleteRoom: (id: string) => void;
  onUpdateAvailability: (roomId: string, rows: AdminRoomAvailabilityRow[]) => void;
}

const AVAILABILITY_STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "Available" },
  { value: "LIMITED", label: "Limited Units" },
  { value: "UNAVAILABLE", label: "Unavailable / Booked" },
  { value: "MAINTENANCE", label: "Maintenance Hold" },
];

function statusBadgeVariant(status: AvailabilityStatus) {
  switch (status) {
    case "AVAILABLE":
      return "sage" as const;
    case "LIMITED":
      return "oat" as const;
    case "UNAVAILABLE":
      return "rust" as const;
    case "MAINTENANCE":
      return "mocha" as const;
  }
}

function getTodayLocalIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function RoomsManagerPanel({
  currentUserRole,
  rooms,
  onUpsertRoom,
  onDeleteRoom,
  onUpdateAvailability,
}: RoomsManagerPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [roomModalOpen, setRoomModalOpen] = React.useState(false);
  const [editingRoomId, setEditingRoomId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [selectedRoomId, setSelectedRoomId] = React.useState<string>(
    rooms[0]?.id ?? ""
  );
  const [availForm, setAvailForm] = React.useState({
    startDate: getTodayLocalIso(),
    endDate: getTodayLocalIso(),
    status: "AVAILABLE" as AvailabilityStatus,
    availableUnits: "",
    overridePriceRupees: "",
    notes: "",
  });
  const [savingAvail, setSavingAvail] = React.useState(false);

  const [roomForm, setRoomForm] = React.useState({
    name: "",
    roomType: "",
    shortDescription: "",
    description: "",
    amenitiesText: "",
    bedConfiguration: "",
    totalUnits: "",
    maxAdults: "",
    maxChildren: "",
    maxOccupancy: "",
    pricePerNightRupees: "",
    isAirConditioned: true,
    isBookableOnline: false,
    isFeatured: false,
    isActive: true,
    imageUrl: "",
    imageAlt: "",
    slotKey: "guest_rooms",
    displayOrder: "0",
  });

  const effectiveRoomId = React.useMemo(
    () =>
      rooms.some((r) => r.id === selectedRoomId)
        ? selectedRoomId
        : rooms[0]?.id ?? "",
    [rooms, selectedRoomId]
  );

  const selectedRoom = rooms.find((r) => r.id === effectiveRoomId) ?? null;

  const openCreateRoom = () => {
    setEditingRoomId(null);
    setRoomForm({
      name: "",
      roomType: "Family AC Room",
      shortDescription: "",
      description: "",
      amenitiesText: "Air Conditioning, Attached Bathroom, Housekeeping",
      bedConfiguration: "",
      totalUnits: "",
      maxAdults: "",
      maxChildren: "",
      maxOccupancy: "",
      pricePerNightRupees: "",
      isAirConditioned: true,
      isBookableOnline: false,
      isFeatured: false,
      isActive: true,
      imageUrl: "",
      imageAlt: "",
      slotKey: "guest_rooms",
      displayOrder: String(rooms.length + 1),
    });
    setRoomModalOpen(true);
  };

  const openEditRoom = (room: AdminRoomRow) => {
    setEditingRoomId(room.id);
    setRoomForm({
      name: room.name,
      roomType: room.roomType,
      shortDescription: room.shortDescription ?? "",
      description: room.description ?? "",
      amenitiesText: room.amenities.join(", "),
      bedConfiguration: room.bedConfiguration ?? "",
      totalUnits: room.totalUnits !== null ? String(room.totalUnits) : "",
      maxAdults: room.maxAdults !== null ? String(room.maxAdults) : "",
      maxChildren: room.maxChildren !== null ? String(room.maxChildren) : "",
      maxOccupancy: room.maxOccupancy !== null ? String(room.maxOccupancy) : "",
      pricePerNightRupees:
        room.pricePerNightInPaise !== null
          ? String(Math.round(room.pricePerNightInPaise / 100))
          : "",
      isAirConditioned: room.isAirConditioned,
      isBookableOnline: room.isBookableOnline,
      isFeatured: room.isFeatured,
      isActive: room.isActive,
      imageUrl: room.imageUrl ?? "",
      imageAlt: room.imageAlt ?? "",
      slotKey: room.slotKey ?? "guest_rooms",
      displayOrder: String(room.displayOrder),
    });
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parseNullableInt = (val: string) =>
        val.trim() ? Number.parseInt(val.trim(), 10) : null;

      const tariffRupees = roomForm.pricePerNightRupees.trim();
      const pricePerNightInPaise = tariffRupees
        ? Math.round(Number(tariffRupees) * 100)
        : null;

      const payload = {
        name: roomForm.name,
        roomType: roomForm.roomType,
        shortDescription: roomForm.shortDescription || null,
        description: roomForm.description || null,
        amenities: roomForm.amenitiesText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        bedConfiguration: roomForm.bedConfiguration || null,
        totalUnits: parseNullableInt(roomForm.totalUnits),
        maxAdults: parseNullableInt(roomForm.maxAdults),
        maxChildren: parseNullableInt(roomForm.maxChildren),
        maxOccupancy: parseNullableInt(roomForm.maxOccupancy),
        pricePerNightInPaise,
        isAirConditioned: roomForm.isAirConditioned,
        isBookableOnline: roomForm.isBookableOnline,
        isFeatured: roomForm.isFeatured,
        isActive: roomForm.isActive,
        imageUrl: roomForm.imageUrl.trim() || null,
        imageAlt: roomForm.imageAlt.trim() || null,
        slotKey: roomForm.slotKey.trim() || null,
        displayOrder: Number.parseInt(roomForm.displayOrder || "0", 10) || 0,
      };

      const res = editingRoomId
        ? await updateRoomAction(editingRoomId, payload)
        : await createRoomAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save room",
          description: res.error.message,
        });
        return;
      }

      onUpsertRoom(res.data);
      setRoomModalOpen(false);
      pushToast({
        tone: "success",
        title: editingRoomId ? "Room category updated" : "Room category added",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async (room: AdminRoomRow) => {
    if (!isAdmin) return;
    setBusyId(room.id);
    try {
      const res = await deleteRoomAction(room.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeleteRoom(room.id);
      pushToast({ tone: "success", title: `Deleted room "${room.name}"` });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpsertAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRoomId) return;
    setSavingAvail(true);
    try {
      const overrideRupees = availForm.overridePriceRupees.trim();
      const payload = {
        startDate: availForm.startDate,
        endDate: availForm.endDate,
        status: availForm.status,
        availableUnits: availForm.availableUnits.trim()
          ? Number.parseInt(availForm.availableUnits.trim(), 10)
          : null,
        overridePriceInPaise: overrideRupees
          ? Math.round(Number(overrideRupees) * 100)
          : null,
        notes: availForm.notes.trim() || null,
      };

      const res = await upsertRoomAvailabilityAction(effectiveRoomId, payload);
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Availability update failed",
          description: res.error.message,
        });
        return;
      }

      onUpdateAvailability(effectiveRoomId, res.data);
      pushToast({
        tone: "success",
        title: "Room availability updated",
        description: res.message,
      });
    } finally {
      setSavingAvail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Rooms List */}
      <Card tone="warm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-2xl text-[#4A3728]">
              Rooms &amp; Family AC Accommodation
            </CardTitle>
            <CardDescription>
              Configure room categories, amenities, optional room counts, and
              tariffs. Leave counts or prices blank when handled on request.
            </CardDescription>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={openCreateRoom}
          >
            Add Room Category
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {rooms.length === 0 ? (
            <EmptyState
              title="No rooms configured"
              description="Add a family AC room category to publish accommodation details."
              actionLabel="Add Room Category"
              onAction={openCreateRoom}
            />
          ) : (
            rooms.map((room) => (
              <div
                key={room.id}
                className="flex flex-col gap-4 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 gap-3.5">
                  <div className="hidden w-24 shrink-0 sm:block">
                    <SlotImage
                      slotKey={room.slotKey || "guest_rooms"}
                      src={room.imageUrl}
                      alt={room.imageAlt || room.name}
                      aspectRatio="4:3"
                      roundedClassName="rounded-lg"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-xl font-semibold text-[#4A3728]">
                        {room.name}
                      </span>
                      <Badge variant="oat">{room.roomType}</Badge>
                      {room.isAirConditioned ? <Badge variant="sage">AC</Badge> : null}
                      {room.isFeatured ? <Badge variant="rust">Featured</Badge> : null}
                      {!room.isActive ? <Badge variant="outline">Inactive</Badge> : null}
                    </div>
                    {room.shortDescription ? (
                      <p className="text-sm text-[#2A2A2A]/80">{room.shortDescription}</p>
                    ) : null}
                    <p className="text-xs text-[#2A2A2A]/75">
                      <strong>Tariff:</strong>{" "}
                      {room.pricePerNightInPaise !== null
                        ? `₹${(room.pricePerNightInPaise / 100).toFixed(0)} / night`
                        : "Tariff confirmed on enquiry"}
                      {" • "}
                      <strong>Units:</strong>{" "}
                      {room.totalUnits !== null ? room.totalUnits : "Not specified"}
                      {" • "}
                      <strong>Max Occupancy:</strong>{" "}
                      {room.maxOccupancy !== null ? room.maxOccupancy : "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => openEditRoom(room)}
                  >
                    Edit
                  </Button>
                  {isAdmin ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busyId === room.id}
                      leftIcon={
                        <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                      }
                      onClick={() => handleDeleteRoom(room)}
                      aria-label={`Delete room ${room.name}`}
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

      {/* Date-Range Availability Editor */}
      {rooms.length > 0 ? (
        <Card tone="warm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
              <CardTitle className="text-2xl text-[#4A3728]">
                Date-Range Room Availability
              </CardTitle>
            </div>
            <CardDescription>
              Mark specific dates as Available, Limited, Unavailable, or under
              Maintenance (up to 90 days per update). Unconfigured dates remain
              open for guest enquiry.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleUpsertAvailability} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Select
                  label="Room Category"
                  value={effectiveRoomId}
                  options={rooms.map((r) => ({ value: r.id, label: r.name }))}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                />
                <Input
                  label="Start Date"
                  type="date"
                  required
                  value={availForm.startDate}
                  onChange={(e) =>
                    setAvailForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                />
                <Input
                  label="End Date"
                  type="date"
                  required
                  value={availForm.endDate}
                  onChange={(e) =>
                    setAvailForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                />
                <Select
                  label="Availability Status"
                  value={availForm.status}
                  options={AVAILABILITY_STATUS_OPTIONS}
                  onChange={(e) =>
                    setAvailForm((prev) => ({
                      ...prev,
                      status: e.target.value as AvailabilityStatus,
                    }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Available Units (Optional)"
                  type="number"
                  min="0"
                  placeholder="Leave blank if unset"
                  value={availForm.availableUnits}
                  onChange={(e) =>
                    setAvailForm((prev) => ({
                      ...prev,
                      availableUnits: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Override Nightly Tariff ₹ (Optional)"
                  type="number"
                  min="0"
                  placeholder="Default room tariff"
                  value={availForm.overridePriceRupees}
                  onChange={(e) =>
                    setAvailForm((prev) => ({
                      ...prev,
                      overridePriceRupees: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Internal Availability Note"
                  placeholder="e.g. Group reservation hold"
                  value={availForm.notes}
                  onChange={(e) =>
                    setAvailForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={savingAvail}>
                  Apply Date Range Availability
                </Button>
              </div>
            </form>

            {selectedRoom ? (
              <div className="space-y-2 border-t border-[#4A3728]/12 pt-4">
                <h4 className="font-serif text-lg font-semibold text-[#4A3728]">
                  Configured Dates for {selectedRoom.name}
                </h4>
                {selectedRoom.availability.length === 0 ? (
                  <p className="text-sm text-[#2A2A2A]/75">
                    No explicit date overrides configured yet. All future dates are
                    currently treated as unconfigured / open for enquiry.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedRoom.availability.slice(0, 30).map((av) => (
                      <div
                        key={av.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#4A3728]/12 bg-[#F5EFE6]/70 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#4A3728]">{av.date}</p>
                          <p className="text-[#2A2A2A]/75">
                            {av.availableUnits !== null
                              ? `${av.availableUnits} unit(s)`
                              : "Units unset"}
                            {av.notes ? ` • ${av.notes}` : ""}
                          </p>
                        </div>
                        <Badge variant={statusBadgeVariant(av.status)}>
                          {av.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Room Create/Edit Modal */}
      <Modal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoomId ? "Edit Room Category" : "Add Room Category"}
        size="lg"
      >
        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Room Category Name"
              required
              value={roomForm.name}
              onChange={(e) => setRoomForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <Input
              label="Room Type Label"
              required
              placeholder="e.g. Family AC Suite"
              value={roomForm.roomType}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, roomType: e.target.value }))
              }
            />
          </div>

          <Input
            label="Short Summary"
            value={roomForm.shortDescription}
            onChange={(e) =>
              setRoomForm((prev) => ({ ...prev, shortDescription: e.target.value }))
            }
          />

          <Textarea
            label="Full Room Description"
            rows={3}
            value={roomForm.description}
            onChange={(e) =>
              setRoomForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Amenities (comma-separated)"
              value={roomForm.amenitiesText}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, amenitiesText: e.target.value }))
              }
            />
            <Input
              label="Bed Configuration"
              placeholder="e.g. Double Bed + Family Seating"
              value={roomForm.bedConfiguration}
              onChange={(e) =>
                setRoomForm((prev) => ({
                  ...prev,
                  bedConfiguration: e.target.value,
                }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              label="Total Units"
              type="number"
              min="1"
              placeholder="Optional"
              value={roomForm.totalUnits}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, totalUnits: e.target.value }))
              }
            />
            <Input
              label="Max Adults"
              type="number"
              min="1"
              placeholder="Optional"
              value={roomForm.maxAdults}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, maxAdults: e.target.value }))
              }
            />
            <Input
              label="Max Children"
              type="number"
              min="0"
              placeholder="Optional"
              value={roomForm.maxChildren}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, maxChildren: e.target.value }))
              }
            />
            <Input
              label="Max Occupancy"
              type="number"
              min="1"
              placeholder="Optional"
              value={roomForm.maxOccupancy}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, maxOccupancy: e.target.value }))
              }
            />
            <Input
              label="Tariff / Night (₹)"
              type="number"
              min="0"
              placeholder="Optional"
              value={roomForm.pricePerNightRupees}
              onChange={(e) =>
                setRoomForm((prev) => ({
                  ...prev,
                  pricePerNightRupees: e.target.value,
                }))
              }
            />
          </div>

          <div className="grid gap-3 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={roomForm.isAirConditioned}
                onChange={(e) =>
                  setRoomForm((prev) => ({
                    ...prev,
                    isAirConditioned: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Air-Conditioned (AC)</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={roomForm.isActive}
                onChange={(e) =>
                  setRoomForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Active &amp; Accepting Enquiries</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={roomForm.isFeatured}
                onChange={(e) =>
                  setRoomForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Featured on Homepage</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={roomForm.isBookableOnline}
                onChange={(e) =>
                  setRoomForm((prev) => ({
                    ...prev,
                    isBookableOnline: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Future Online Booking Hook</span>
            </label>
          </div>

          <ImageUploadField
            label="Room Photo"
            value={roomForm.imageUrl}
            alt={roomForm.imageAlt || roomForm.name || "Guest room"}
            slotKey={roomForm.slotKey || "guest_rooms"}
            onChange={(nextUrl) =>
              setRoomForm((prev) => ({ ...prev, imageUrl: nextUrl }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Image Alt Text"
              value={roomForm.imageAlt}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, imageAlt: e.target.value }))
              }
            />
            <Input
              label="Fallback Slot Key"
              value={roomForm.slotKey}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, slotKey: e.target.value }))
              }
            />
            <Input
              label="Display Order"
              type="number"
              min="0"
              value={roomForm.displayOrder}
              onChange={(e) =>
                setRoomForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRoomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingRoomId ? "Save Changes" : "Create Room"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
