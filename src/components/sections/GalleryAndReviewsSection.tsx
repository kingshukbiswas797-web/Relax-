"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Expand, MessageSquareQuote, Star } from "lucide-react";
import { GALLERY_CATEGORY_LABELS } from "@/components/forms/form-utils";
import { GalleryLightbox } from "@/components/gallery";
import type {
  ImageSlotOverridesMap,
  PublicGalleryImage,
  PublicReviewStats,
  PublicTestimonial,
  ReviewsPageData,
} from "@/components/sections/public-types";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  SlotImage,
} from "@/components/ui";

export interface GalleryAndReviewsSectionProps {
  featuredGallery: PublicGalleryImage[];
  approvedReviews: PublicTestimonial[];
  reviewStats: PublicReviewStats;
  imageSlotOverrides: ImageSlotOverridesMap;
  showReviewsSection?: boolean;
}

function renderStars(rating: number) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`h-4 w-4 ${
            value <= rating
              ? "fill-[#A44A3F] text-[#A44A3F]"
              : "text-[#4A3728]/25"
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function GalleryAndReviewsSection({
  featuredGallery,
  approvedReviews,
  reviewStats,
  imageSlotOverrides,
  showReviewsSection = true,
}: GalleryAndReviewsSectionProps) {
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  return (
    <section className="border-b border-[#4A3728]/15 bg-[#EDE4D7]/45 py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Gallery Preview with Lightbox */}
        <div className="space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <Badge variant="oat">Visual Tour</Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                Spaces &amp; Moments at Relax
              </h2>
              <p className="text-base leading-relaxed text-[#2A2A2A]/85">
                Preview our AC dining halls, private cottages, open garden
                lawn, kitchen signatures, and guest rooms.
              </p>
            </div>
            <Link
              href="/gallery"
              className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-lg border border-[#4A3728]/30 bg-[#FAF6F0] px-4 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8 md:self-auto"
            >
              <span>Open Full Gallery</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {featuredGallery.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredGallery.map((img, idx) => (
                <article
                  key={img.id}
                  className="overflow-hidden rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Inspect ${img.title} in gallery lightbox`}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
                  >
                    <SlotImage
                      slotKey={img.slotKey || "gallery_events_ambience"}
                      overrides={imageSlotOverrides}
                      src={img.imageUrl}
                      alt={img.altText || img.title}
                      aspectRatio="4:3"
                      roundedClassName="rounded-none"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-[#4A3728]/10 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#A44A3F]">
                          {GALLERY_CATEGORY_LABELS[img.category]}
                        </p>
                        <p className="truncate font-serif text-lg font-semibold text-[#4A3728]">
                          {img.title}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#4A3728]/20 bg-[#F5EFE6] text-[#4A3728] transition-colors group-hover:bg-[#4A3728] group-hover:text-[#F5EFE6]"
                      >
                        <Expand className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Gallery images coming soon"
              description="Photographs uploaded by the Relax team will appear here."
              actionLabel="Browse Gallery"
              actionHref="/gallery"
            />
          )}
        </div>

        {/* Authentic Guest Reviews Preview */}
        {showReviewsSection ? (
          <div className="space-y-8 border-t border-[#4A3728]/15 pt-12">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl space-y-2.5">
                <Badge variant="sage">Guest Voices</Badge>
                <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                  Authentic Guest Reviews
                </h2>
                <p className="text-base leading-relaxed text-[#2A2A2A]/85">
                  {reviewStats.totalApproved > 0 &&
                  reviewStats.averageRating !== null
                    ? `Rated ${reviewStats.averageRating} out of 5 across ${reviewStats.totalApproved} moderated guest review${reviewStats.totalApproved === 1 ? "" : "s"}.`
                    : "Every guest review published here is submitted by a real visitor and verified through moderation."}
                </p>
              </div>
              <Link
                href="/reviews"
                className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34] md:self-auto"
              >
                <span>Read &amp; Share Reviews</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {approvedReviews.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2">
                {approvedReviews.map((review) => (
                  <Card key={review.id} tone="warm">
                    <CardContent className="space-y-3 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {renderStars(review.rating)}
                        {review.visitContext ? (
                          <Badge variant="oat">{review.visitContext}</Badge>
                        ) : null}
                      </div>

                      {review.title ? (
                        <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                          {review.title}
                        </h3>
                      ) : null}

                      <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                        &ldquo;{review.comment}&rdquo;
                      </p>

                      <div className="border-t border-[#4A3728]/10 pt-3 text-xs text-[#2A2A2A]/75">
                        <span className="font-semibold text-[#4A3728]">
                          {review.guestName}
                        </span>
                        {review.guestLocation ? (
                          <span> • {review.guestLocation}</span>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<MessageSquareQuote className="h-5 w-5" aria-hidden="true" />}
                title="Be the first guest to leave a verified review"
                description="We never publish fabricated ratings or sample testimonials. Share your dining or stay experience with Relax in Tehatta, and our team will review it for publishing."
                actionLabel="Share Your Experience"
                actionHref="/reviews#submit-review"
              />
            )}
          </div>
        ) : null}
      </div>

      <GalleryLightbox
        images={featuredGallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={setLightboxIndex}
      />
    </section>
  );
}

export interface ReviewsCatalogClientProps {
  initialData: ReviewsPageData;
}

export function ReviewsCatalogClient({
  initialData,
}: ReviewsCatalogClientProps) {
  const [reviews, setReviews] = React.useState<PublicTestimonial[]>(
    initialData.reviews
  );
  const [stats, setStats] = React.useState<PublicReviewStats>(initialData.stats);
  const [page, setPage] = React.useState(initialData.page);
  const [totalPages, setTotalPages] = React.useState(initialData.totalPages);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadPage = React.useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: String(initialData.pageSize),
        });
        const res = await fetch(`/api/testimonials?${params.toString()}`);
        const payload = await res.json().catch(() => null);

        if (!res.ok || !payload?.success || !Array.isArray(payload.data)) {
          setError(
            payload?.error?.message || "Unable to load guest reviews right now."
          );
          return;
        }

        setReviews(payload.data as PublicTestimonial[]);
        setPage(payload.meta?.page ?? targetPage);
        setTotalPages(payload.meta?.totalPages ?? 1);
        if (payload.meta?.stats) {
          setStats(payload.meta.stats as PublicReviewStats);
        }
      } catch {
        setError("Network error while loading guest reviews.");
      } finally {
        setLoading(false);
      }
    },
    [initialData.pageSize]
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-6 rounded-2xl border border-[#4A3728]/18 bg-[#FAF6F0] p-6 md:grid-cols-12">
        <div className="space-y-2 md:col-span-5">
          <p className="text-xs font-semibold tracking-wider text-[#A44A3F]">
            Verified Guest Feedback
          </p>
          {stats.totalApproved > 0 && stats.averageRating !== null ? (
            <>
              <div className="flex items-baseline gap-2.5">
                <span className="font-serif text-5xl font-semibold text-[#4A3728]">
                  {stats.averageRating}
                </span>
                <span className="text-sm text-[#2A2A2A]/75">/ 5.0</span>
              </div>
              {renderStars(Math.round(stats.averageRating))}
              <p className="text-sm text-[#2A2A2A]/80">
                Based on {stats.totalApproved} moderated guest review
                {stats.totalApproved === 1 ? "" : "s"}.
              </p>
            </>
          ) : (
            <>
              <p className="font-serif text-3xl font-semibold text-[#4A3728]">
                Awaiting First Published Review
              </p>
              <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
                No guest reviews have been approved yet. All published ratings
                are calculated strictly from verified visitor submissions.
              </p>
            </>
          )}
        </div>

        <div className="space-y-2 md:col-span-7">
          {([5, 4, 3, 2, 1] as const).map((star) => {
            const count = stats.breakdown[star] ?? 0;
            const pct =
              stats.totalApproved > 0
                ? Math.round((count / stats.totalApproved) * 100)
                : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-12 shrink-0 font-medium text-[#4A3728]">
                  {star} star{star === 1 ? "" : "s"}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EDE4D7]">
                  <div
                    className="h-full rounded-full bg-[#A44A3F]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[#2A2A2A]/75">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingState count={3} label="Loading guest reviews" />
      ) : error ? (
        <ErrorState
          title="Unable to load guest reviews"
          description={error}
          onRetry={() => void loadPage(page)}
        />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="h-5 w-5" aria-hidden="true" />}
          title="No published guest reviews yet"
          description="Share your dining, cottage, garden, or accommodation experience using the form below. New submissions enter moderation before appearing publicly."
          actionLabel="Write a Review"
          actionHref="#submit-review"
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {reviews.map((review) => (
            <Card key={review.id} tone="warm">
              <CardContent className="space-y-3 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {renderStars(review.rating)}
                  {review.visitContext ? (
                    <Badge variant="oat">{review.visitContext}</Badge>
                  ) : null}
                </div>

                {review.title ? (
                  <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                    {review.title}
                  </h3>
                ) : null}

                <p className="text-sm leading-relaxed text-[#2A2A2A]/85">
                  &ldquo;{review.comment}&rdquo;
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4A3728]/10 pt-3 text-xs text-[#2A2A2A]/75">
                  <span>
                    <strong className="font-semibold text-[#4A3728]">
                      {review.guestName}
                    </strong>
                    {review.guestLocation ? ` • ${review.guestLocation}` : ""}
                  </span>
                  <span>
                    {new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                    }).format(new Date(review.createdAt))}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={(nextPage) => void loadPage(nextPage)}
      />
    </div>
  );
}
