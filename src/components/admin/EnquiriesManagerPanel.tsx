"use client";

import * as React from "react";
import { BedDouble, CalendarClock, Mail, Pencil, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch, formatEnumLabel } from "./adminApi";
import type {
  ContactMessageDTO,
  EnquiryStatus,
  PaginationMeta,
  RoomEnquiryDTO,
  TableReservationDTO,
} from "./AdminTypes";

const STATUS_OPTIONS: Array<{ value: EnquiryStatus; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CANCELLED", label: "Cancelled" },
];

function getStatusBadgeVariant(
  status: EnquiryStatus
): "pending" | "default" | "confirmed" | "sage" | "cancelled" {
  switch (status) {
    case "PENDING":
      return "pending";
    case "CONTACTED":
      return "default";
    case "CONFIRMED":
      return "confirmed";
    case "RESOLVED":
      return "sage";
    case "CANCELLED":
      return "cancelled";
  }
}

type QueueKind = "room" | "table" | "contact";

export function EnquiriesManagerPanel() {
  const { showToast } = useToast();

  const [queue, setQueue] = React.useState<QueueKind>("room");
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [page, setPage] = React.useState(1);

  const [roomEnquiries, setRoomEnquiries] = React.useState<RoomEnquiryDTO[]>([]);
  const [reservations, setReservations] = React.useState<TableReservationDTO[]>([]);
  const [contacts, setContacts] = React.useState<ContactMessageDTO[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Edit modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [activeRecord, setActiveRecord] = React.useState<{
    kind: QueueKind;
    id: string;
    referenceCode: string;
    title: string;
    status: EnquiryStatus;
    internalNotes: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (statusFilter) params.set("status", statusFilter);

    try {
      if (queue === "room") {
        const res = await adminFetch<RoomEnquiryDTO[]>(
          `/api/room-enquiries?${params.toString()}`
        );
        setRoomEnquiries(res.data);
        if (res.meta) setMeta(res.meta);
      } else if (queue === "table") {
        const res = await adminFetch<TableReservationDTO[]>(
          `/api/reservations?${params.toString()}`
        );
        setReservations(res.data);
        if (res.meta) setMeta(res.meta);
      } else {
        const res = await adminFetch<ContactMessageDTO[]>(
          `/api/contact?${params.toString()}`
        );
        setContacts(res.data);
        if (res.meta) setMeta(res.meta);
      }
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load enquiries."
      );
    } finally {
      setLoading(false);
    }
  }, [queue, statusFilter, page]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (statusFilter) params.set("status", statusFilter);

      try {
        if (queue === "room") {
          const res = await adminFetch<RoomEnquiryDTO[]>(
            `/api/room-enquiries?${params.toString()}`
          );
          if (!active) return;
          setRoomEnquiries(res.data);
          if (res.meta) setMeta(res.meta);
        } else if (queue === "table") {
          const res = await adminFetch<TableReservationDTO[]>(
            `/api/reservations?${params.toString()}`
          );
          if (!active) return;
          setReservations(res.data);
          if (res.meta) setMeta(res.meta);
        } else {
          const res = await adminFetch<ContactMessageDTO[]>(
            `/api/contact?${params.toString()}`
          );
          if (!active) return;
          setContacts(res.data);
          if (res.meta) setMeta(res.meta);
        }
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load enquiries."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [queue, statusFilter, page]);

  function openEditor(record: {
    kind: QueueKind;
    id: string;
    referenceCode: string;
    title: string;
    status: EnquiryStatus;
    internalNotes: string | null;
  }) {
    setModalError(null);
    setActiveRecord({
      ...record,
      internalNotes: record.internalNotes ?? "",
    });
    setModalOpen(true);
  }

  async function handleSaveUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRecord) return;
    setModalError(null);
    setSaving(true);

    const endpoint =
      activeRecord.kind === "room"
        ? `/api/room-enquiries/${activeRecord.id}`
        : activeRecord.kind === "table"
          ? `/api/reservations/${activeRecord.id}`
          : `/api/contact/${activeRecord.id}`;

    try {
      await adminFetch(endpoint, {
        method: "PATCH",
        body: JSON.stringify({
          status: activeRecord.status,
          internalNotes: activeRecord.internalNotes.trim() || null,
        }),
      });
      showToast({
        title: `Updated ${activeRecord.referenceCode}`,
        description: `Status set to ${formatEnumLabel(activeRecord.status)}`,
        variant: "success",
      });
      setModalOpen(false);
      await loadQueue();
    } catch (err) {
      setModalError(
        err instanceof AdminApiError ? err.message : "Failed to update record."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Enquiries &amp; Guest Messages
          </h2>
          <p className="text-sm text-[#5C534B]">
            Review booking requests, table reservations, and messages with internal staff notes.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadQueue()}
          isLoading={loading}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {/* Queue Selector + Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setQueue("room");
              setPage(1);
            }}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              queue === "room"
                ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]"
            }`}
          >
            <BedDouble className="h-4 w-4" aria-hidden="true" />
            Room Enquiries
          </button>
          <button
            type="button"
            onClick={() => {
              setQueue("table");
              setPage(1);
            }}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              queue === "table"
                ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]"
            }`}
          >
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            Table Reservations
          </button>
          <button
            type="button"
            onClick={() => {
              setQueue("contact");
              setPage(1);
            }}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              queue === "contact"
                ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728]"
            }`}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Contact Messages
          </button>
        </div>

        <Select
          label="Filter by Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: "All statuses" },
            ...STATUS_OPTIONS,
          ]}
          wrapperClassName="w-full sm:w-52"
        />
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadQueue()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ) : queue === "room" ? (
        roomEnquiries.length === 0 ? (
          <EmptyState
            title="No room enquiries found"
            description="New room booking enquiries from the website will appear here."
          />
        ) : (
          <div className="space-y-3">
            {roomEnquiries.map((item) => (
              <Card key={item.id} elevated>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#A44A3F]">
                          {item.referenceCode}
                        </span>
                        <Badge variant={getStatusBadgeVariant(item.status)}>
                          {formatEnumLabel(item.status)}
                        </Badge>
                        {item.room && (
                          <Badge variant="outline">{item.room.name}</Badge>
                        )}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                        {item.guestName} · {item.contactNumber}
                      </h3>
                      <p className="text-sm text-[#5C534B]">
                        Check-in: <strong className="text-[#2A2A2A]">{item.checkInDate}</strong>{" "}
                        · Check-out:{" "}
                        <strong className="text-[#2A2A2A]">{item.checkOutDate}</strong> ·{" "}
                        {item.guestsCount} guest(s)
                        {item.guestEmail ? ` · ${item.guestEmail}` : ""}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        openEditor({
                          kind: "room",
                          id: item.id,
                          referenceCode: item.referenceCode,
                          title: `${item.guestName} (${item.checkInDate} to ${item.checkOutDate})`,
                          status: item.status,
                          internalNotes: item.internalNotes,
                        })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Update Status &amp; Notes
                    </Button>
                  </div>

                  {item.specialRequirements && (
                    <p className="rounded-md bg-[#F5EFE6] p-2.5 text-sm text-[#2A2A2A]">
                      <span className="font-semibold text-[#4A3728]">Guest request: </span>
                      {item.specialRequirements}
                    </p>
                  )}

                  {item.internalNotes && (
                    <p className="rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 text-sm text-[#4A3728]">
                      <span className="font-semibold">Internal notes: </span>
                      {item.internalNotes}
                    </p>
                  )}

                  <p className="text-xs text-[#5C534B]">
                    Submitted: {new Date(item.createdAt).toLocaleString("en-IN")}
                    {item.handledByAdmin
                      ? ` · Last handled by ${item.handledByAdmin.name} (${item.handledByAdmin.role})`
                      : ""}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : queue === "table" ? (
        reservations.length === 0 ? (
          <EmptyState
            title="No table reservations found"
            description="New table reservation requests from the Dining page will appear here."
          />
        ) : (
          <div className="space-y-3">
            {reservations.map((item) => (
              <Card key={item.id} elevated>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#A44A3F]">
                          {item.referenceCode}
                        </span>
                        <Badge variant={getStatusBadgeVariant(item.status)}>
                          {formatEnumLabel(item.status)}
                        </Badge>
                        {item.diningArea && (
                          <Badge variant="outline">{item.diningArea.name}</Badge>
                        )}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                        {item.guestName} · {item.contactNumber}
                      </h3>
                      <p className="text-sm text-[#5C534B]">
                        Date: <strong className="text-[#2A2A2A]">{item.preferredDate}</strong> ·
                        Time: <strong className="text-[#2A2A2A]">{item.preferredTime}</strong> ·{" "}
                        {item.guestsCount} guest(s)
                        {item.guestEmail ? ` · ${item.guestEmail}` : ""}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        openEditor({
                          kind: "table",
                          id: item.id,
                          referenceCode: item.referenceCode,
                          title: `${item.guestName} (${item.preferredDate} ${item.preferredTime})`,
                          status: item.status,
                          internalNotes: item.internalNotes,
                        })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Update Status &amp; Notes
                    </Button>
                  </div>

                  {item.additionalRequests && (
                    <p className="rounded-md bg-[#F5EFE6] p-2.5 text-sm text-[#2A2A2A]">
                      <span className="font-semibold text-[#4A3728]">Requests: </span>
                      {item.additionalRequests}
                    </p>
                  )}

                  {item.internalNotes && (
                    <p className="rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 text-sm text-[#4A3728]">
                      <span className="font-semibold">Internal notes: </span>
                      {item.internalNotes}
                    </p>
                  )}

                  <p className="text-xs text-[#5C534B]">
                    Submitted: {new Date(item.createdAt).toLocaleString("en-IN")}
                    {item.handledByAdmin
                      ? ` · Last handled by ${item.handledByAdmin.name} (${item.handledByAdmin.role})`
                      : ""}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : contacts.length === 0 ? (
        <EmptyState
          title="No contact messages found"
          description="Messages submitted on the Contact page will appear here."
        />
      ) : (
        <div className="space-y-3">
          {contacts.map((item) => (
            <Card key={item.id} elevated>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#A44A3F]">
                        {item.referenceCode}
                      </span>
                      <Badge variant={getStatusBadgeVariant(item.status)}>
                        {formatEnumLabel(item.status)}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                      {item.senderName}
                      {item.subject ? ` — ${item.subject}` : ""}
                    </h3>
                    <p className="text-sm text-[#5C534B]">
                      {item.contactNumber ? `Phone: ${item.contactNumber}` : ""}
                      {item.contactNumber && item.email ? " · " : ""}
                      {item.email ? `Email: ${item.email}` : ""}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      openEditor({
                        kind: "contact",
                        id: item.id,
                        referenceCode: item.referenceCode,
                        title: `${item.senderName}${item.subject ? ` — ${item.subject}` : ""}`,
                        status: item.status,
                        internalNotes: item.internalNotes,
                      })
                    }
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Update Status &amp; Notes
                  </Button>
                </div>

                <p className="rounded-md bg-[#F5EFE6] p-3 text-sm text-[#2A2A2A]">
                  {item.message}
                </p>

                {item.internalNotes && (
                  <p className="rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 text-sm text-[#4A3728]">
                    <span className="font-semibold">Internal notes: </span>
                    {item.internalNotes}
                  </p>
                )}

                <p className="text-xs text-[#5C534B]">
                  Submitted: {new Date(item.createdAt).toLocaleString("en-IN")}
                  {item.handledByAdmin
                    ? ` · Last handled by ${item.handledByAdmin.name} (${item.handledByAdmin.role})`
                    : ""}
                </p>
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
        title={
          activeRecord
            ? `Manage ${activeRecord.referenceCode}`
            : "Update Enquiry"
        }
        description={activeRecord?.title}
      >
        {activeRecord && (
          <form onSubmit={handleSaveUpdate} className="space-y-4">
            {modalError && (
              <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
                {modalError}
              </p>
            )}

            <Select
              label="Workflow Status"
              value={activeRecord.status}
              onChange={(e) =>
                setActiveRecord((prev) =>
                  prev ? { ...prev, status: e.target.value as EnquiryStatus } : null
                )
              }
              options={STATUS_OPTIONS}
            />

            <Textarea
              label="Internal Staff Notes (never shown publicly)"
              rows={4}
              placeholder="Record callback time, room assignment, tariff quoted, or resolution notes..."
              value={activeRecord.internalNotes}
              onChange={(e) =>
                setActiveRecord((prev) =>
                  prev ? { ...prev, internalNotes: e.target.value } : null
                )
              }
            />

            <div className="flex justify-end gap-2 border-t border-[#E6DDD0] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={saving}>
                Save Update
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
