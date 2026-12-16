"use client";

import * as React from "react";
import type { AdminRole, EnquiryStatus } from "@prisma/client";
import { Pencil, Search, Trash2 } from "lucide-react";
import {
  deleteContactMessageAction,
  deleteRoomEnquiryAction,
  deleteTableReservationAction,
  updateContactMessageAction,
  updateRoomEnquiryAction,
  updateTableReservationAction,
} from "@/app/admin/actions";
import type {
  AdminBookingEnquiryRow,
  AdminContactMessageRow,
  AdminTableReservationRow,
} from "@/components/admin/AdminTypes";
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

export interface EnquiriesManagerPanelProps {
  currentUserRole: AdminRole;
  bookingEnquiries: AdminBookingEnquiryRow[];
  tableReservations: AdminTableReservationRow[];
  contactMessages: AdminContactMessageRow[];
  onUpdateBooking: (row: AdminBookingEnquiryRow) => void;
  onDeleteBooking: (id: string) => void;
  onUpdateReservation: (row: AdminTableReservationRow) => void;
  onDeleteReservation: (id: string) => void;
  onUpdateContact: (row: AdminContactMessageRow) => void;
  onDeleteContact: (id: string) => void;
}

type EnquirySubTab = "rooms" | "tables" | "contacts";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "ARCHIVED", label: "Archived" },
];

const EDIT_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending (Awaiting Staff Follow-up)" },
  { value: "CONTACTED", label: "Contacted Guest" },
  { value: "RESOLVED", label: "Resolved / Completed" },
  { value: "ARCHIVED", label: "Archived" },
];

function badgeVariantForStatus(status: EnquiryStatus) {
  switch (status) {
    case "PENDING":
      return "rust" as const;
    case "CONTACTED":
      return "mocha" as const;
    case "RESOLVED":
      return "sage" as const;
    case "ARCHIVED":
      return "oat" as const;
  }
}

export function EnquiriesManagerPanel({
  currentUserRole,
  bookingEnquiries,
  tableReservations,
  contactMessages,
  onUpdateBooking,
  onDeleteBooking,
  onUpdateReservation,
  onDeleteReservation,
  onUpdateContact,
  onDeleteContact,
}: EnquiriesManagerPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [subTab, setSubTab] = React.useState<EnquirySubTab>("rooms");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [editingRoom, setEditingRoom] = React.useState<AdminBookingEnquiryRow | null>(null);
  const [editingTable, setEditingTable] = React.useState<AdminTableReservationRow | null>(null);
  const [editingContact, setEditingContact] = React.useState<AdminContactMessageRow | null>(null);

  const [editStatus, setEditStatus] = React.useState<EnquiryStatus>("PENDING");
  const [editNotes, setEditNotes] = React.useState<string>("");

  const q = searchQuery.trim().toLowerCase();

  const filteredBookings = React.useMemo(
    () =>
      bookingEnquiries.filter((item) => {
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        if (!q) return true;
        return (
          item.guestName.toLowerCase().includes(q) ||
          item.enquiryReference.toLowerCase().includes(q) ||
          item.guestPhone.toLowerCase().includes(q) ||
          (item.roomName ?? "").toLowerCase().includes(q)
        );
      }),
    [bookingEnquiries, statusFilter, q]
  );

  const filteredTables = React.useMemo(
    () =>
      tableReservations.filter((item) => {
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        if (!q) return true;
        return (
          item.guestName.toLowerCase().includes(q) ||
          item.enquiryReference.toLowerCase().includes(q) ||
          item.guestPhone.toLowerCase().includes(q) ||
          (item.diningAreaName ?? "").toLowerCase().includes(q)
        );
      }),
    [tableReservations, statusFilter, q]
  );

  const filteredContacts = React.useMemo(
    () =>
      contactMessages.filter((item) => {
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        if (!q) return true;
        return (
          item.senderName.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          (item.senderPhone ?? "").toLowerCase().includes(q) ||
          (item.senderEmail ?? "").toLowerCase().includes(q)
        );
      }),
    [contactMessages, statusFilter, q]
  );

  const openEditRoom = (item: AdminBookingEnquiryRow) => {
    setEditingTable(null);
    setEditingContact(null);
    setEditingRoom(item);
    setEditStatus(item.status);
    setEditNotes(item.internalNotes ?? "");
  };

  const openEditTable = (item: AdminTableReservationRow) => {
    setEditingRoom(null);
    setEditingContact(null);
    setEditingTable(item);
    setEditStatus(item.status);
    setEditNotes(item.internalNotes ?? "");
  };

  const openEditContact = (item: AdminContactMessageRow) => {
    setEditingRoom(null);
    setEditingTable(null);
    setEditingContact(item);
    setEditStatus(item.status);
    setEditNotes(item.internalNotes ?? "");
  };

  const closeModal = () => {
    setEditingRoom(null);
    setEditingTable(null);
    setEditingContact(null);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = editingRoom?.id || editingTable?.id || editingContact?.id;
    if (!targetId) return;

    setBusyId(targetId);
    try {
      if (editingRoom) {
        const res = await updateRoomEnquiryAction(editingRoom.id, {
          status: editStatus,
          internalNotes: editNotes.trim() || null,
        });
        if (!res.ok) {
          pushToast({ tone: "error", title: "Update failed", description: res.error.message });
          return;
        }
        onUpdateBooking(res.data);
        pushToast({ tone: "success", title: "Room enquiry updated" });
        closeModal();
      } else if (editingTable) {
        const res = await updateTableReservationAction(editingTable.id, {
          status: editStatus,
          internalNotes: editNotes.trim() || null,
        });
        if (!res.ok) {
          pushToast({ tone: "error", title: "Update failed", description: res.error.message });
          return;
        }
        onUpdateReservation(res.data);
        pushToast({ tone: "success", title: "Table reservation updated" });
        closeModal();
      } else if (editingContact) {
        const res = await updateContactMessageAction(editingContact.id, {
          status: editStatus,
          internalNotes: editNotes.trim() || null,
        });
        if (!res.ok) {
          pushToast({ tone: "error", title: "Update failed", description: res.error.message });
          return;
        }
        onUpdateContact(res.data);
        pushToast({ tone: "success", title: "Contact message updated" });
        closeModal();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (kind: EnquirySubTab, id: string) => {
    if (!isAdmin) return;
    setBusyId(id);
    try {
      if (kind === "rooms") {
        const res = await deleteRoomEnquiryAction(id);
        if (!res.ok) {
          pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
          return;
        }
        onDeleteBooking(id);
        pushToast({ tone: "success", title: "Room enquiry deleted" });
      } else if (kind === "tables") {
        const res = await deleteTableReservationAction(id);
        if (!res.ok) {
          pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
          return;
        }
        onDeleteReservation(id);
        pushToast({ tone: "success", title: "Table reservation deleted" });
      } else {
        const res = await deleteContactMessageAction(id);
        if (!res.ok) {
          pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
          return;
        }
        onDeleteContact(id);
        pushToast({ tone: "success", title: "Contact message deleted" });
      }
    } finally {
      setBusyId(null);
    }
  };

  const pendingRooms = bookingEnquiries.filter((b) => b.status === "PENDING").length;
  const pendingTables = tableReservations.filter((t) => t.status === "PENDING").length;
  const pendingContacts = contactMessages.filter((c) => c.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl text-[#4A3728]">
                Enquiries &amp; Guest Requests
              </CardTitle>
              <CardDescription>
                Track room booking enquiries, dining table reservations, and contact
                messages. Update status and internal staff coordination notes.
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={subTab === "rooms" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("rooms")}
            >
              Room Bookings ({bookingEnquiries.length})
              {pendingRooms > 0 ? ` • ${pendingRooms} pending` : ""}
            </Button>
            <Button
              variant={subTab === "tables" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("tables")}
            >
              Table Reservations ({tableReservations.length})
              {pendingTables > 0 ? ` • ${pendingTables} pending` : ""}
            </Button>
            <Button
              variant={subTab === "contacts" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("contacts")}
            >
              Contact Messages ({contactMessages.length})
              {pendingContacts > 0 ? ` • ${pendingContacts} pending` : ""}
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4A3728]/55"
                aria-hidden="true"
              />
              <Input
                aria-label="Search enquiries"
                placeholder="Search guest name, reference, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              aria-label="Filter by enquiry status"
              value={statusFilter}
              options={STATUS_OPTIONS}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {subTab === "rooms" ? (
            filteredBookings.length === 0 ? (
              <EmptyState
                title="No matching room enquiries"
                description="Room booking requests submitted on the Rooms page will appear here."
              />
            ) : (
              filteredBookings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-[#4A3728]">
                          {item.guestName}
                        </span>
                        <Badge variant="oat">{item.enquiryReference}</Badge>
                        <Badge variant={badgeVariantForStatus(item.status)}>
                          {item.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-[#2A2A2A]">
                        <strong>Dates:</strong> {item.checkInDate} → {item.checkOutDate}{" "}
                        • <strong>Guests:</strong> {item.adultsCount} adult(s)
                        {item.childrenCount > 0 ? `, ${item.childrenCount} child(ren)` : ""}
                        {" • "}
                        <strong>Rooms:</strong> {item.roomsRequested}
                        {item.roomName ? ` (${item.roomName})` : ""}
                      </p>
                      <p className="text-xs text-[#2A2A2A]/80">
                        Phone: {item.guestPhone}
                        {item.guestEmail ? ` • Email: ${item.guestEmail}` : ""}
                        {item.handledByName ? ` • Handled by ${item.handledByName}` : ""}
                      </p>
                      {item.specialRequests ? (
                        <p className="text-xs text-[#2A2A2A]/80">
                          <strong>Guest request:</strong> {item.specialRequests}
                        </p>
                      ) : null}
                      {item.internalNotes ? (
                        <p className="rounded-md bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#4A3728]">
                          <strong>Internal note:</strong> {item.internalNotes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => openEditRoom(item)}
                      >
                        Update
                      </Button>
                      {isAdmin ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={busyId === item.id}
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />}
                          onClick={() => handleDelete("rooms", item.id)}
                          aria-label={`Delete room enquiry ${item.enquiryReference}`}
                        >
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )
          ) : null}

          {subTab === "tables" ? (
            filteredTables.length === 0 ? (
              <EmptyState
                title="No matching table enquiries"
                description="Dining table reservation requests submitted on the Dining page will appear here."
              />
            ) : (
              filteredTables.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-[#4A3728]">
                          {item.guestName}
                        </span>
                        <Badge variant="oat">{item.enquiryReference}</Badge>
                        <Badge variant={badgeVariantForStatus(item.status)}>
                          {item.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-[#2A2A2A]">
                        <strong>Date &amp; Slot:</strong> {item.reservationDate} •{" "}
                        {item.preferredTimeSlot} • <strong>Party:</strong>{" "}
                        {item.partySize} guest(s)
                        {item.diningAreaName ? ` • ${item.diningAreaName}` : ""}
                      </p>
                      <p className="text-xs text-[#2A2A2A]/80">
                        Phone: {item.guestPhone}
                        {item.guestEmail ? ` • Email: ${item.guestEmail}` : ""}
                        {item.occasion ? ` • Occasion: ${item.occasion}` : ""}
                        {item.handledByName ? ` • Handled by ${item.handledByName}` : ""}
                      </p>
                      {item.specialRequests ? (
                        <p className="text-xs text-[#2A2A2A]/80">
                          <strong>Guest request:</strong> {item.specialRequests}
                        </p>
                      ) : null}
                      {item.internalNotes ? (
                        <p className="rounded-md bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#4A3728]">
                          <strong>Internal note:</strong> {item.internalNotes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => openEditTable(item)}
                      >
                        Update
                      </Button>
                      {isAdmin ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={busyId === item.id}
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />}
                          onClick={() => handleDelete("tables", item.id)}
                          aria-label={`Delete table enquiry ${item.enquiryReference}`}
                        >
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )
          ) : null}

          {subTab === "contacts" ? (
            filteredContacts.length === 0 ? (
              <EmptyState
                title="No matching contact messages"
                description="Guest messages submitted from the Contact & Location page will appear here."
              />
            ) : (
              filteredContacts.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-[#4A3728]">
                          {item.senderName}
                        </span>
                        <Badge variant={badgeVariantForStatus(item.status)}>
                          {item.status}
                        </Badge>
                        {item.enquiryTopic ? (
                          <Badge variant="outline">{item.enquiryTopic}</Badge>
                        ) : null}
                      </div>
                      <p className="text-sm font-medium text-[#4A3728]">{item.subject}</p>
                      <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                        {item.message}
                      </p>
                      <p className="text-xs text-[#2A2A2A]/75">
                        {item.senderPhone ? `Phone: ${item.senderPhone}` : ""}
                        {item.senderPhone && item.senderEmail ? " • " : ""}
                        {item.senderEmail ? `Email: ${item.senderEmail}` : ""}
                        {item.handledByName ? ` • Handled by ${item.handledByName}` : ""}
                      </p>
                      {item.internalNotes ? (
                        <p className="rounded-md bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#4A3728]">
                          <strong>Internal note:</strong> {item.internalNotes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => openEditContact(item)}
                      >
                        Update
                      </Button>
                      {isAdmin ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={busyId === item.id}
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />}
                          onClick={() => handleDelete("contacts", item.id)}
                          aria-label={`Delete contact message from ${item.senderName}`}
                        >
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )
          ) : null}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(editingRoom || editingTable || editingContact)}
        onClose={closeModal}
        title={
          editingRoom
            ? `Update Room Enquiry (${editingRoom.enquiryReference})`
            : editingTable
            ? `Update Table Enquiry (${editingTable.enquiryReference})`
            : editingContact
            ? `Update Contact Message (${editingContact.senderName})`
            : "Update Enquiry"
        }
        description="Update follow-up status and private staff coordination notes."
      >
        <form onSubmit={handleSaveModal} className="space-y-4">
          <Select
            label="Follow-up Status"
            value={editStatus}
            options={EDIT_STATUS_OPTIONS}
            onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
          />

          <Textarea
            label="Internal Staff Notes (Private)"
            rows={4}
            placeholder="Record call outcomes, room preference, or follow-up reminders..."
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
            hint="Internal notes are never exposed on public pages."
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={Boolean(
                busyId &&
                  busyId ===
                    (editingRoom?.id || editingTable?.id || editingContact?.id)
              )}
            >
              Save Update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
