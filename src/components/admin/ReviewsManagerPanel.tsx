"use client";

import * as React from "react";
import { CheckCircle2, Lock, RefreshCw, Star, Trash2, XCircle } from "lucide-react";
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
  AdminRole,
  ModerationStatus,
  PaginationMeta,
  TestimonialDTO,
} from "./AdminTypes";

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All reviews" },
  { value: "PENDING", label: "Pending moderation" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export interface ReviewsManagerPanelProps {
  role: AdminRole;
}

export function ReviewsManagerPanel({ role }: ReviewsManagerPanelProps) {
  const { showToast } = useToast();
  const [reviews, setReviews] = React.useState<TestimonialDTO[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [activeReview, setActiveReview] = React.useState<TestimonialDTO | null>(null);
  const [modStatus, setModStatus] = React.useState<ModerationStatus>("APPROVED");
  const [modFeatured, setModFeatured] = React.useState(false);
  const [modNotes, setModNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const loadReviews = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      scope: "all",
      page: String(page),
      limit: "12",
    });
    if (statusFilter) params.set("status", statusFilter);

    try {
      const res = await adminFetch<TestimonialDTO[]>(
        `/api/testimonials?${params.toString()}`
      );
      setReviews(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load reviews."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams({
        scope: "all",
        page: String(page),
        limit: "12",
      });
      if (statusFilter) params.set("status", statusFilter);

      try {
        const res = await adminFetch<TestimonialDTO[]>(
          `/api/testimonials?${params.toString()}`
        );
        if (!active) return;
        setReviews(res.data);
        if (res.meta) setMeta(res.meta);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load reviews."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, statusFilter]);

  async function quickModerate(
    review: TestimonialDTO,
    patch: { status?: ModerationStatus; isFeatured?: boolean }
  ) {
    try {
      await adminFetch(`/api/testimonials/${review.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      showToast({
        title: `Updated review by ${review.guestName}`,
        variant: "success",
      });
      await loadReviews();
    } catch (err) {
      showToast({
        title: "Moderation update failed",
        description: err instanceof AdminApiError ? err.message : "Update failed.",
        variant: "error",
      });
    }
  }

  function openModerationModal(review: TestimonialDTO) {
    setActiveReview(review);
    setModStatus(review.status);
    setModFeatured(review.isFeatured);
    setModNotes(review.moderatorNotes ?? "");
    setModalOpen(true);
  }

  async function handleSaveModeration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeReview) return;
    setSaving(true);
    try {
      await adminFetch(`/api/testimonials/${activeReview.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: modStatus,
          isFeatured: modFeatured,
          moderatorNotes: modNotes.trim() || null,
        }),
      });
      showToast({
        title: `Saved moderation for ${activeReview.guestName}`,
        variant: "success",
      });
      setModalOpen(false);
      await loadReviews();
    } catch (err) {
      showToast({
        title: "Save failed",
        description: err instanceof AdminApiError ? err.message : "Save failed.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(review: TestimonialDTO) {
    if (role !== "ADMIN") return;
    if (!window.confirm(`Permanently delete review by "${review.guestName}"?`)) {
      return;
    }
    try {
      await adminFetch(`/api/testimonials/${review.id}`, { method: "DELETE" });
      showToast({
        title: `Deleted review by ${review.guestName}`,
        variant: "success",
      });
      await loadReviews();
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
            Guest Reviews Moderation
          </h2>
          <p className="text-sm text-[#5C534B]">
            Only approved reviews are shown publicly. Permanent deletion is restricted to ADMIN accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role !== "ADMIN" && (
            <Badge variant="outline">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Delete: ADMIN only
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadReviews()}
            isLoading={loading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      <Select
        label="Filter by Moderation Status"
        value={statusFilter}
        onChange={(e) => {
          setStatusFilter(e.target.value);
          setPage(1);
        }}
        options={STATUS_FILTERS}
        wrapperClassName="w-full sm:w-60"
      />

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadReviews()}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-lg" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No guest reviews yet"
          description="Authentic guest reviews submitted via the public /reviews page will appear here for moderation."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={review.id} elevated>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                        {review.guestName}
                      </h3>
                      <Badge
                        variant={
                          review.status === "APPROVED"
                            ? "confirmed"
                            : review.status === "REJECTED"
                              ? "cancelled"
                              : "pending"
                        }
                      >
                        {formatEnumLabel(review.status)}
                      </Badge>
                      {review.isFeatured && (
                        <Badge variant="mocha">
                          <Star className="h-3 w-3" aria-hidden="true" />
                          Featured
                        </Badge>
                      )}
                      {review.rating !== null && (
                        <Badge variant="outline">Rating: {review.rating} / 5</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#5C534B]">
                      {[review.guestLocation, review.visitContext]
                        .filter(Boolean)
                        .join(" · ") || "Guest visit"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {review.status !== "APPROVED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void quickModerate(review, { status: "APPROVED" })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#4B5941]" aria-hidden="true" />
                        Approve
                      </Button>
                    )}
                    {review.status !== "REJECTED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void quickModerate(review, { status: "REJECTED" })
                        }
                      >
                        <XCircle className="h-3.5 w-3.5 text-[#8B3D33]" aria-hidden="true" />
                        Reject
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openModerationModal(review)}
                    >
                      Notes &amp; Feature
                    </Button>
                    {role === "ADMIN" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDelete(review)}
                        className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>

                <p className="rounded-md bg-[#F5EFE6] p-3 text-sm leading-relaxed text-[#2A2A2A]">
                  {review.comment}
                </p>

                {review.moderatorNotes && (
                  <p className="rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-2.5 text-xs text-[#4A3728]">
                    <span className="font-semibold">Moderator notes: </span>
                    {review.moderatorNotes}
                  </p>
                )}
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
          activeReview
            ? `Moderate Review: ${activeReview.guestName}`
            : "Moderate Review"
        }
      >
        <form onSubmit={handleSaveModeration} className="space-y-4">
          <Select
            label="Moderation Status"
            value={modStatus}
            onChange={(e) => setModStatus(e.target.value as ModerationStatus)}
            options={[
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
            ]}
          />

          <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
            <input
              type="checkbox"
              checked={modFeatured}
              onChange={(e) => setModFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#A44A3F]"
            />
            Feature this review on homepage
          </label>

          <Textarea
            label="Internal Moderator Notes (never shown publicly)"
            rows={3}
            value={modNotes}
            onChange={(e) => setModNotes(e.target.value)}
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
              Save Moderation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
