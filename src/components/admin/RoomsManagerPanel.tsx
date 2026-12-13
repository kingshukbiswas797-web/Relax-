"use client";

import * as React from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Snowflake,
  Star,
  Trash2,
  X,
} from "lucide-react";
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
  Select,
  Skeleton,
  SlotImage,
  Textarea,
  useToast,
} from "@/components/ui";
import {
  AdminApiError,
  adminFetch,
  formatEnumLabel,
  formatInrPrice,
} from "./adminApi";
import type {
  AvailabilityStatus,
  RoomAvailabilityRowDTO,
  RoomDTO,
} from "./AdminTypes";
import { ImageUploadField } from "./ImageUploadField";

const AVAILABILITY_STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  label: string;
}> = [
  { value: "AVAILABLE", label: "Available" },
  { value: "BOOKED", label: "Booked" },
  { value: "BLOCKED", label: "Blocked (Maintenance/Hold)" },
  { value: "ENQUIRY_HOLD", label: "Enquiry Hold" },
];

const STATUS_BADGE_MAP: Record<
  AvailabilityStatus,
  "sage" | "cancelled" | "pending" | "default"
> = {
  AVAILABLE: "sage",
  BOOKED: "cancelled",
  BLOCKED: "cancelled",
  ENQUIRY_HOLD: "pending",
};

function getMonthDays(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstDay; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(monthIndex + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push(`${year}-${mm}-${dd}`);
  }
  return cells;
}

export interface RoomsManagerPanelProps {
  initialAvailability?: RoomAvailabilityRowDTO[];
}

export function RoomsManagerPanel({
  initialAvailability = [],
}: RoomsManagerPanelProps) {
  const { showToast } = useToast();
  const [rooms, setRooms] = React.useState<RoomDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Availability map: key = `${roomId}:${date}`
  const [availabilityMap, setAvailabilityMap] = React.useState<
    Record<string, RoomAvailabilityRowDTO>
  >(() => {
    const initial: Record<string, RoomAvailabilityRowDTO> = {};
    for (const row of initialAvailability) {
      initial[`${row.roomId}:${row.date}`] = row;
    }
    return initial;
  });

  // Room create/edit modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingRoom, setEditingRoom] = React.useState<RoomDTO | null>(null);
  const [savingRoom, setSavingRoom] = React.useState(false);
  const [roomFormError, setRoomFormError] = React.useState<string | null>(null);
  const [newPhotoUrl, setNewPhotoUrl] = React.useState("");
  const [roomForm, setRoomForm] = React.useState({
    name: "",
    roomNumber: "",
    description: "",
    isAc: true,
    bedConfiguration: "",
    maxOccupancy: "",
    totalUnits: "",
    facilitiesText: "",
    photos: ["/placeholders/rooms.svg"] as string[],
    pricePerNight: "",
    priceNote: "",
    isAvailable: true,
    availabilityNote: "",
    isFeatured: false,
    displayOrder: "0",
  });

  // Availability Calendar / Range Editor state
  const [selectedRoomId, setSelectedRoomId] = React.useState("");
  const [calendarMonth, setCalendarMonth] = React.useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDates, setSelectedDates] = React.useState<string[]>([]);
  const [rangeStart, setRangeStart] = React.useState("");
  const [rangeEnd, setRangeEnd] = React.useState("");
  const [availStatus, setAvailStatus] = React.useState<AvailabilityStatus>("BOOKED");
  const [unitsAvailable, setUnitsAvailable] = React.useState("");
  const [availNotes, setAvailNotes] = React.useState("");
  const [savingAvail, setSavingAvail] = React.useState(false);
  const [availError, setAvailError] = React.useState<string | null>(null);
  const [rangeCheckResult, setRangeCheckResult] = React.useState<{
    available: boolean;
    reason?: string;
    blockedDates: string[];
  } | null>(null);

  const loadRooms = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<RoomDTO[]>("/api/rooms?includeUnavailable=true");
      setRooms(res.data);
      if (res.data.length > 0) {
        setSelectedRoomId((prev) =>
          prev && res.data.some((r) => r.id === prev) ? prev : res.data[0].id
        );
      }
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load rooms."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<RoomDTO[]>("/api/rooms?includeUnavailable=true");
        if (!active) return;
        setRooms(res.data);
        if (res.data.length > 0) {
          setSelectedRoomId((prev) =>
            prev && res.data.some((r) => r.id === prev) ? prev : res.data[0].id
          );
        }
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load rooms."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function openCreateRoom() {
    setEditingRoom(null);
    setRoomFormError(null);
    setNewPhotoUrl("");
    setRoomForm({
      name: "",
      roomNumber: "",
      description: "",
      isAc: true,
      bedConfiguration: "",
      maxOccupancy: "",
      totalUnits: "",
      facilitiesText: "Air Conditioning, En-suite Bathroom, Fresh Linens",
      photos: ["/placeholders/rooms.svg"],
      pricePerNight: "",
      priceNote: "Tariff available on enquiry",
      isAvailable: true,
      availabilityNote: "Confirmed on enquiry by Relax staff",
      isFeatured: false,
      displayOrder: String(rooms.length + 1),
    });
    setModalOpen(true);
  }

  function openEditRoom(room: RoomDTO) {
    setEditingRoom(room);
    setRoomFormError(null);
    setNewPhotoUrl("");
    setRoomForm({
      name: room.name,
      roomNumber: room.roomNumber ?? "",
      description: room.description,
      isAc: room.isAc,
      bedConfiguration: room.bedConfiguration,
      maxOccupancy: room.maxOccupancy !== null ? String(room.maxOccupancy) : "",
      totalUnits: room.totalUnits !== null ? String(room.totalUnits) : "",
      facilitiesText: room.facilities.join(", "),
      photos: room.photos.length > 0 ? room.photos : [],
      pricePerNight: room.pricePerNight !== null ? String(room.pricePerNight) : "",
      priceNote: room.priceNote ?? "",
      isAvailable: room.isAvailable,
      availabilityNote: room.availabilityNote ?? "",
      isFeatured: room.isFeatured,
      displayOrder: String(room.displayOrder),
    });
    setModalOpen(true);
  }

  async function handleSaveRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRoomFormError(null);

    const maxOccupancy =
      roomForm.maxOccupancy.trim() === ""
        ? null
        : Number(roomForm.maxOccupancy.trim());
    const totalUnits =
      roomForm.totalUnits.trim() === ""
        ? null
        : Number(roomForm.totalUnits.trim());
    const pricePerNight =
      roomForm.pricePerNight.trim() === ""
        ? null
        : Number(roomForm.pricePerNight.trim());

    if (maxOccupancy !== null && (!Number.isInteger(maxOccupancy) || maxOccupancy < 1)) {
      setRoomFormError("Max occupancy must be blank or a positive integer.");
      return;
    }
    if (totalUnits !== null && (!Number.isInteger(totalUnits) || totalUnits < 1)) {
      setRoomFormError("Total units must be blank or a positive integer.");
      return;
    }
    if (pricePerNight !== null && (!Number.isFinite(pricePerNight) || pricePerNight < 0)) {
      setRoomFormError("Price per night must be blank or a valid non-negative number.");
      return;
    }

    const facilities = roomForm.facilitiesText
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);

    const body = {
      name: roomForm.name.trim(),
      roomNumber: roomForm.roomNumber.trim() || null,
      description: roomForm.description.trim(),
      isAc: roomForm.isAc,
      bedConfiguration: roomForm.bedConfiguration.trim(),
      maxOccupancy,
      totalUnits,
      facilities,
      photos: roomForm.photos,
      imageSlotKey: "rooms",
      pricePerNight,
      priceNote: roomForm.priceNote.trim() || null,
      isAvailable: roomForm.isAvailable,
      availabilityNote: roomForm.availabilityNote.trim() || null,
      isFeatured: roomForm.isFeatured,
      displayOrder: Number(roomForm.displayOrder) || 0,
    };

    setSavingRoom(true);
    try {
      if (editingRoom) {
        await adminFetch(`/api/rooms/${editingRoom.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: `Updated ${body.name}`, variant: "success" });
      } else {
        await adminFetch("/api/rooms", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: `Created ${body.name}`, variant: "success" });
      }
      setModalOpen(false);
      await loadRooms();
    } catch (err) {
      setRoomFormError(
        err instanceof AdminApiError ? err.message : "Failed to save room."
      );
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleDeleteRoom(room: RoomDTO) {
    if (!window.confirm(`Delete room "${room.name}"?`)) return;
    try {
      await adminFetch(`/api/rooms/${room.id}`, { method: "DELETE" });
      showToast({ title: `Deleted ${room.name}`, variant: "success" });
      await loadRooms();
    } catch (err) {
      showToast({
        title: "Delete failed",
        description: err instanceof AdminApiError ? err.message : "Unable to delete room.",
        variant: "error",
      });
    }
  }

  function toggleCalendarDate(dateStr: string) {
    setSelectedDates((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr].sort()
    );
  }

  async function handleSaveAvailability(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAvailError(null);

    if (!selectedRoomId) {
      setAvailError("Select a room first.");
      return;
    }

    const useRange = Boolean(rangeStart && rangeEnd);
    if (!useRange && selectedDates.length === 0) {
      setAvailError("Select at least one date on the calendar or enter a start and end date.");
      return;
    }

    const parsedUnits =
      unitsAvailable.trim() === "" ? null : Number(unitsAvailable.trim());
    if (parsedUnits !== null && (!Number.isInteger(parsedUnits) || parsedUnits < 0)) {
      setAvailError("Units available must be blank or a non-negative whole number.");
      return;
    }

    setSavingAvail(true);
    try {
      const payload = {
        ...(selectedDates.length > 0 ? { dates: selectedDates } : {}),
        ...(useRange ? { startDate: rangeStart, endDate: rangeEnd } : {}),
        status: availStatus,
        unitsAvailable: parsedUnits,
        notes: availNotes.trim() || null,
      };

      const res = await adminFetch<RoomAvailabilityRowDTO[]>(
        `/api/rooms/${selectedRoomId}/availability`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );

      setAvailabilityMap((prev) => {
        const next = { ...prev };
        for (const row of res.data) {
          next[`${row.roomId}:${row.date}`] = row;
        }
        return next;
      });

      setSelectedDates([]);
      showToast({
        title: `Updated ${res.data.length} availability date(s)`,
        variant: "success",
      });
    } catch (err) {
      setAvailError(
        err instanceof AdminApiError
          ? err.message
          : "Failed to update room availability."
      );
    } finally {
      setSavingAvail(false);
    }
  }

  async function handleCheckRangeAvailability() {
    setAvailError(null);
    setRangeCheckResult(null);
    if (!selectedRoomId || !rangeStart || !rangeEnd) {
      setAvailError("Choose a room, Start Date, and End Date to check live availability.");
      return;
    }

    try {
      const res = await adminFetch<{
        available: boolean;
        reason?: string;
        blockedDates: string[];
      }>(
        `/api/rooms/${selectedRoomId}/availability?checkIn=${encodeURIComponent(
          rangeStart
        )}&checkOut=${encodeURIComponent(rangeEnd)}`
      );
      setRangeCheckResult(res.data);
    } catch (err) {
      setAvailError(
        err instanceof AdminApiError ? err.message : "Availability check failed."
      );
    }
  }

  const monthCells = getMonthDays(calendarMonth.year, calendarMonth.month);
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(calendarMonth.year, calendarMonth.month, 1)));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Rooms &amp; Availability
          </h2>
          <p className="text-sm text-[#5C534B]">
            Manage Family AC accommodation templates, tariffs, photos, and date-by-date availability.
          </p>
        </div>
        <Button variant="primary" onClick={openCreateRoom}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Room
        </Button>
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadRooms()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-lg" />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <EmptyState
          title="No rooms configured"
          description="Create your Family AC rooms so guests can enquire about stays."
          action={
            <Button variant="primary" onClick={openCreateRoom}>
              Add Room
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rooms.map((room) => (
            <Card key={room.id} elevated>
              <CardContent className="space-y-4 pt-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="w-full shrink-0 overflow-hidden rounded-md border border-[#D5C8B6] sm:w-36">
                    <SlotImage
                      slotKey="rooms"
                      src={room.photos[0]}
                      alt={room.name}
                      aspectRatio="4:3"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                          {room.name}
                        </h3>
                        <p className="text-xs text-[#5C534B]">
                          {room.bedConfiguration}
                          {room.roomNumber ? ` · Unit ${room.roomNumber}` : ""}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[#4A3728]">
                        {room.pricePerNight !== null
                          ? `${formatInrPrice(room.pricePerNight)} / night`
                          : room.priceNote || "Tariff on enquiry"}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-sm text-[#2A2A2A]">
                      {room.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={room.isAvailable ? "sage" : "cancelled"}>
                        {room.isAvailable ? "Accepting Enquiries" : "Paused"}
                      </Badge>
                      {room.isAc && (
                        <Badge variant="mocha">
                          <Snowflake className="h-3 w-3" aria-hidden="true" />
                          AC
                        </Badge>
                      )}
                      {room.isFeatured && (
                        <Badge variant="rust">
                          <Star className="h-3 w-3" aria-hidden="true" />
                          Featured
                        </Badge>
                      )}
                      <Badge variant="outline">
                        Units: {room.totalUnits ?? "Unset"}
                      </Badge>
                      <Badge variant="outline">
                        Max Guests: {room.maxOccupancy ?? "Unset"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#E6DDD0] pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditRoom(room)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Details
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedRoomId(room.id);
                      document
                        .getElementById("room-availability-calendar")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Manage Calendar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDeleteRoom(room)}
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

      {/* Room Availability Calendar & Date-Range Editor */}
      {rooms.length > 0 && (
        <Card id="room-availability-calendar" elevated>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <CalendarDays className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
              Room Availability Calendar &amp; Date-Range Editor
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              {/* Interactive Calendar Grid */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Select
                    label="Room"
                    value={selectedRoomId}
                    onChange={(e) => {
                      setSelectedRoomId(e.target.value);
                      setSelectedDates([]);
                      setRangeCheckResult(null);
                    }}
                    options={rooms.map((r) => ({ value: r.id, label: r.name }))}
                    wrapperClassName="min-w-[220px]"
                  />

                  <div className="flex items-center gap-2 pt-5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label="Previous month"
                      onClick={() =>
                        setCalendarMonth((prev) =>
                          prev.month === 0
                            ? { year: prev.year - 1, month: 11 }
                            : { year: prev.year, month: prev.month - 1 }
                        )
                      }
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <span className="min-w-[140px] text-center text-sm font-semibold text-[#4A3728]">
                      {monthLabel}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label="Next month"
                      onClick={() =>
                        setCalendarMonth((prev) =>
                          prev.month === 11
                            ? { year: prev.year + 1, month: 0 }
                            : { year: prev.year, month: prev.month + 1 }
                        )
                      }
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#5C534B]">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {monthCells.map((dateStr, idx) => {
                    if (!dateStr) {
                      return <div key={`empty-${idx}`} className="min-h-[48px]" />;
                    }
                    const record = availabilityMap[`${selectedRoomId}:${dateStr}`];
                    const isSelected = selectedDates.includes(dateStr);
                    const dayNum = Number(dateStr.slice(-2));
                    const status = record?.status;

                    let statusStyle = "border-[#D5C8B6] bg-[#FAF6F0] text-[#2A2A2A]";
                    if (status === "BOOKED" || status === "BLOCKED") {
                      statusStyle = "border-[#E0B7B1] bg-[#F8EAE8] text-[#8B3D33]";
                    } else if (status === "ENQUIRY_HOLD") {
                      statusStyle = "border-[#DFCAA2] bg-[#F6EEDF] text-[#6B4A1B]";
                    } else if (status === "AVAILABLE") {
                      statusStyle = "border-[#B6C7A8] bg-[#E8EDE4] text-[#3E5232]";
                    }

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => toggleCalendarDate(dateStr)}
                        aria-pressed={isSelected}
                        title={
                          record
                            ? `${dateStr}: ${formatEnumLabel(record.status)}${
                                record.notes ? ` — ${record.notes}` : ""
                              }`
                            : `${dateStr}: Default available`
                        }
                        className={[
                          "flex min-h-[48px] flex-col items-center justify-center rounded-md border p-1 text-xs transition-colors cursor-pointer",
                          statusStyle,
                          isSelected
                            ? "ring-2 ring-[#A44A3F] ring-offset-1 ring-offset-[#F5EFE6] font-bold"
                            : "hover:border-[#4A3728]",
                        ].join(" ")}
                      >
                        <span>{dayNum}</span>
                        {status && (
                          <span className="mt-0.5 max-w-full truncate text-[10px] leading-none">
                            {status === "ENQUIRY_HOLD"
                              ? "Hold"
                              : status === "AVAILABLE"
                                ? "Open"
                                : formatEnumLabel(status)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C534B]">
                  <Badge variant="sage">Open / Available</Badge>
                  <Badge variant="pending">Enquiry Hold</Badge>
                  <Badge variant="cancelled">Booked / Blocked</Badge>
                  {selectedDates.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDates([])}
                    >
                      Clear {selectedDates.length} selected
                    </Button>
                  )}
                </div>
              </div>

              {/* Date Range / Bulk Update Form */}
              <form onSubmit={handleSaveAvailability} className="space-y-4 rounded-lg border border-[#E6DDD0] bg-[#F5EFE6]/60 p-4">
                <h3 className="font-serif text-lg font-bold text-[#4A3728]">
                  Update Availability
                </h3>
                <p className="text-xs text-[#5C534B]">
                  Click dates on the calendar ({selectedDates.length} selected) or specify a date range below.
                </p>

                {availError && (
                  <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-2.5 text-xs font-medium text-[#8B3D33]">
                    {availError}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    type="date"
                    label="Start Date (optional)"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                  />
                  <Input
                    type="date"
                    label="End Date (optional)"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Availability Status"
                    value={availStatus}
                    onChange={(e) =>
                      setAvailStatus(e.target.value as AvailabilityStatus)
                    }
                    options={AVAILABILITY_STATUS_OPTIONS}
                  />
                  <Input
                    type="number"
                    min="0"
                    label="Units Available (optional)"
                    placeholder="Leave blank if unset"
                    value={unitsAvailable}
                    onChange={(e) => setUnitsAvailable(e.target.value)}
                  />
                </div>

                <Input
                  label="Internal Availability Note (optional)"
                  placeholder="e.g. Reserved for family event"
                  value={availNotes}
                  onChange={(e) => setAvailNotes(e.target.value)}
                />

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="primary" isLoading={savingAvail}>
                    Save Availability
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCheckRangeAvailability()}
                  >
                    Check Live Range
                  </Button>
                </div>

                {rangeCheckResult && (
                  <div className="rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-3 text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          rangeCheckResult.available
                            ? STATUS_BADGE_MAP.AVAILABLE
                            : STATUS_BADGE_MAP.BLOCKED
                        }
                      >
                        {rangeCheckResult.available ? "Available for Enquiry" : "Blocked"}
                      </Badge>
                    </div>
                    {rangeCheckResult.reason && (
                      <p className="text-[#5C534B]">{rangeCheckResult.reason}</p>
                    )}
                    {rangeCheckResult.blockedDates.length > 0 && (
                      <p className="text-[#8B3D33]">
                        Blocked nights: {rangeCheckResult.blockedDates.join(", ")}
                      </p>
                    )}
                  </div>
                )}
              </form>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Room Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRoom ? `Edit Room: ${editingRoom.name}` : "Add Room"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveRoom} className="space-y-4">
          {roomFormError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {roomFormError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Room Category Name"
              required
              value={roomForm.name}
              onChange={(e) => setRoomForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label="Room Number / Code (optional)"
              placeholder="Leave blank if template"
              value={roomForm.roomNumber}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, roomNumber: e.target.value }))
              }
            />
          </div>

          <Textarea
            label="Description"
            required
            rows={3}
            value={roomForm.description}
            onChange={(e) =>
              setRoomForm((f) => ({ ...f, description: e.target.value }))
            }
            helperText="At least 10 characters."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Bed Configuration"
              required
              value={roomForm.bedConfiguration}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, bedConfiguration: e.target.value }))
              }
            />
            <Input
              type="number"
              min="1"
              label="Max Occupancy (optional)"
              placeholder="Leave blank if unset"
              value={roomForm.maxOccupancy}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, maxOccupancy: e.target.value }))
              }
            />
            <Input
              type="number"
              min="1"
              label="Total Units (optional)"
              placeholder="Leave blank if unset"
              value={roomForm.totalUnits}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, totalUnits: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              type="number"
              min="0"
              step="0.01"
              label="Tariff / Night (INR, optional)"
              placeholder="Leave blank for enquiry"
              value={roomForm.pricePerNight}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, pricePerNight: e.target.value }))
              }
            />
            <Input
              label="Price Note"
              placeholder="Tariff available on enquiry"
              value={roomForm.priceNote}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, priceNote: e.target.value }))
              }
            />
            <Input
              type="number"
              min="0"
              label="Display Order"
              value={roomForm.displayOrder}
              onChange={(e) =>
                setRoomForm((f) => ({ ...f, displayOrder: e.target.value }))
              }
            />
          </div>

          <Input
            label="Facilities (comma-separated)"
            value={roomForm.facilitiesText}
            onChange={(e) =>
              setRoomForm((f) => ({ ...f, facilitiesText: e.target.value }))
            }
          />

          <Input
            label="Availability Note"
            placeholder="Confirmed on enquiry by Relax staff"
            value={roomForm.availabilityNote}
            onChange={(e) =>
              setRoomForm((f) => ({ ...f, availabilityNote: e.target.value }))
            }
          />

          {/* Room Photos Array + Upload */}
          <div className="space-y-3">
            <ImageUploadField
              label="Add Room Photo"
              slotKey="rooms"
              value={newPhotoUrl}
              onChange={(url) => {
                setNewPhotoUrl(url);
                if (url && (url.startsWith("/") || url.startsWith("http"))) {
                  setRoomForm((f) =>
                    f.photos.includes(url)
                      ? f
                      : { ...f, photos: [...f.photos, url] }
                  );
                }
              }}
              helperText="Uploading automatically adds the photo to this room's photo list."
            />
            {roomForm.photos.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {roomForm.photos.map((photo, idx) => (
                  <div
                    key={`${photo}-${idx}`}
                    className="relative overflow-hidden rounded-md border border-[#D5C8B6] bg-[#FAF6F0]"
                  >
                    <SlotImage
                      slotKey="rooms"
                      src={photo}
                      alt={`${roomForm.name || "Room"} photo ${idx + 1}`}
                      aspectRatio="4:3"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRoomForm((f) => ({
                          ...f,
                          photos: f.photos.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label={`Remove room photo ${idx + 1}`}
                      className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#2A2A2A]/75 text-[#FAF6F0] hover:bg-[#A44A3F] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={roomForm.isAc}
                onChange={(e) => setRoomForm((f) => ({ ...f, isAc: e.target.checked }))}
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Air-conditioned (AC)
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={roomForm.isAvailable}
                onChange={(e) =>
                  setRoomForm((f) => ({ ...f, isAvailable: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Accepting enquiries
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={roomForm.isFeatured}
                onChange={(e) =>
                  setRoomForm((f) => ({ ...f, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Featured on homepage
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
            <Button type="submit" variant="primary" isLoading={savingRoom}>
              {editingRoom ? "Save Room" : "Create Room"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
