"use client";

import * as React from "react";
import type { AdminRole, ModerationStatus } from "@prisma/client";
import { Check, Star, Trash2, X } from "lucide-react";
import {
  deleteTestimonialAction,
  moderateTestimonialAction,
} from "@/app/admin/actions";
import type { AdminTestimonialRow } from "@/components/admin/AdminTypes";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";

export interface ReviewsManagerPanelProps {
  currentUserRole: AdminRole;
  testimonials: AdminTestimonialRow[];
  onUpdateTestimonial: (row: AdminTestimonialRow) => void;
  onDeleteTestimonial: (id: string) => void;
}

const FILTER_OPTIONS = [
  { value: "ALL", label: "All Reviews" },
  { value: "PENDING", label: "Pending Moderation" },
  { value: "APPROVED", label: "Approved (Published)" },
  { value: "REJECTED", label: "Rejected (Hidden)" },
];

function badgeForModeration(status: ModerationStatus) {
  switch (status) {
    case "PENDING":
      return "rust" as const;
    case "APPROVED":
      return "sage" as const;
    case "REJECTED":
      return "outline" as const;
  }
}

export function ReviewsManagerPanel({
  currentUserRole,
  testimonials,
  onUpdateTestimonial,
  onDeleteTestimonial,
}: ReviewsManagerPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [noteModalItem, setNoteModalItem] = React.useState<AdminTestimonialRow | null>(
    null
  );
  const [noteDraft, setNoteDraft] = React.useState("");

  const filtered = React.useMemo(() => {
    if (statusFilter === "ALL") return testimonials;
    return testimonials.filter((r) => r.status === statusFilter);
  }, [testimonials, statusFilter]);

  const handleModerate = async (
    item: AdminTestimonialRow,
    patch: {
      status?: ModerationStatus;
      isFeatured?: boolean;
      moderationNotes?: string | null;
    }
  ) => {
    setBusyId(item.id);
    try {
      const res = await moderateTestimonialAction(item.id, patch);
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Moderation failed",
          description: res.error.message,
        });
        return;
      }
      onUpdateTestimonial(res.data);
      pushToast({ tone: "success", title: "Review updated" });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModalItem) return;
    await handleModerate(noteModalItem, {
      moderationNotes: noteDraft.trim() || null,
    });
    setNoteModalItem(null);
  };

  const handleDelete = async (item: AdminTestimonialRow) => {
    if (!isAdmin) return;
    setBusyId(item.id);
    try {
      const res = await deleteTestimonialAction(item.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeleteTestimonial(item.id);
      pushToast({ tone: "success", title: "Review deleted" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl text-[#4A3728]">
                Customer Review Moderation
              </CardTitle>
              <CardDescription>
                Only <strong>APPROVED</strong> reviews appear on public pages and
                contribute to guest rating statistics. Moderation notes stay
                strictly private.
              </CardDescription>
            </div>
            <div className="w-full sm:w-56">
              <Select
                aria-label="Filter reviews by moderation status"
                value={statusFilter}
                options={FILTER_OPTIONS}
                onChange={(e) => setStatusFilter(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              title="No reviews in this queue"
              description="Guest reviews submitted on the Reviews page enter PENDING status for your team to verify and approve."
            />
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-xl font-semibold text-[#4A3728]">
                        {item.guestName}
                      </span>
                      <Badge variant={badgeForModeration(item.status)}>
                        {item.status}
                      </Badge>
                      <Badge variant="oat">{item.rating} / 5 ★</Badge>
                      {item.isFeatured ? (
                        <Badge variant="mocha">Featured on Home</Badge>
                      ) : null}
                    </div>

                    {item.title ? (
                      <p className="text-sm font-semibold text-[#4A3728]">
                        {item.title}
                      </p>
                    ) : null}

                    <p className="text-sm leading-relaxed text-[#2A2A2A]">
                      {item.comment}
                    </p>

                    <p className="text-xs text-[#2A2A2A]/75">
                      {item.guestLocation ? `Location: ${item.guestLocation} • ` : ""}
                      {item.visitContext ? `Visit: ${item.visitContext} • ` : ""}
                      Submitted {item.createdAt.slice(0, 10)}
                      {item.moderatedByName
                        ? ` • Moderated by ${item.moderatedByName}`
                        : ""}
                    </p>

                    {item.moderationNotes ? (
                      <p className="rounded-md bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#4A3728]">
                        <strong>Private moderation note:</strong>{" "}
                        {item.moderationNotes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {item.status !== "APPROVED" ? (
                      <Button
                        variant="sage"
                        size="sm"
                        loading={busyId === item.id}
                        leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => handleModerate(item, { status: "APPROVED" })}
                      >
                        Approve
                      </Button>
                    ) : null}

                    {item.status !== "REJECTED" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={busyId === item.id}
                        leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() =>
                          handleModerate(item, { status: "REJECTED", isFeatured: false })
                        }
                      >
                        Reject
                      </Button>
                    ) : null}

                    <Button
                      variant={item.isFeatured ? "secondary" : "outline"}
                      size="sm"
                      disabled={busyId === item.id}
                      leftIcon={<Star className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() =>
                        handleModerate(item, { isFeatured: !item.isFeatured })
                      }
                    >
                      {item.isFeatured ? "Featured" : "Feature"}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setNoteModalItem(item);
                        setNoteDraft(item.moderationNotes ?? "");
                      }}
                    >
                      Notes
                    </Button>

                    {isAdmin ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busyId === item.id}
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                        }
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete review from ${item.guestName}`}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(noteModalItem)}
        onClose={() => setNoteModalItem(null)}
        title="Private Moderation Notes"
        description={
          noteModalItem
            ? `Internal note for review by ${noteModalItem.guestName}`
            : undefined
        }
      >
        <form onSubmit={handleSaveNotes} className="space-y-4">
          <Textarea
            label="Moderation Note"
            rows={4}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            hint="Never exposed on public review listings."
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setNoteModalItem(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={Boolean(busyId)}>
              Save Note
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
