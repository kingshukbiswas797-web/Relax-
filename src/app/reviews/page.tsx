import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MessageSquareQuote, Star } from "lucide-react";
import { ReviewForm } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
} from "@/components/ui";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guest Reviews & Testimonials",
  description:
    "Read moderated guest reviews of Relax in Tehatta, Nadia, West Bengal, or share feedback from your own dining or stay experience.",
};

const PAGE_LIMIT = 12;

interface PublicReview {
  id: string;
  guestName: string;
  guestLocation: string | null;
  visitContext: string | null;
  rating: number | null;
  comment: string;
  isFeatured: boolean;
  createdAt: Date;
}

async function loadApprovedReviews(page: number) {
  try {
    const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
    const skip = (safePage - 1) * PAGE_LIMIT;

    const [items, total] = await Promise.all([
      prisma.testimonial.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        skip,
        take: PAGE_LIMIT,
        select: {
          id: true,
          guestName: true,
          guestLocation: true,
          visitContext: true,
          rating: true,
          comment: true,
          isFeatured: true,
          createdAt: true,
        },
      }),
      prisma.testimonial.count({ where: { status: "APPROVED" } }),
    ]);

    return {
      items: items as PublicReview[],
      total,
      page: safePage,
      totalPages: Math.max(1, Math.ceil(total / PAGE_LIMIT)),
    };
  } catch {
    return {
      items: [] as PublicReview[],
      total: 0,
      page: 1,
      totalPages: 1,
    };
  }
}

function formatReviewDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const requestedPage = Number(params?.page ?? "1");
  const { items, total, page, totalPages } = await loadApprovedReviews(
    Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1
  );

  return (
    <div className="pb-16">
      <PageHeader
        title="Guest Reviews & Testimonials"
        description="Authentic guest reflections published after moderation by the Relax team in Tehatta."
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
                Published Guest Reflections
              </h2>
              <span className="text-xs font-medium text-[#5C534B]">
                {total} published review{total === 1 ? "" : "s"}
              </span>
            </div>

            {items.length === 0 ? (
              <EmptyState
                icon={
                  <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
                }
                title="No guest reviews published yet"
                description="We never publish fabricated quotes or star ratings. Have you visited Relax in Tehatta recently? Be the first guest to share your experience using the review form."
              />
            ) : (
              <div className="space-y-5">
                {items.map((review) => (
                  <Card key={review.id} elevated>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                            {review.guestName}
                          </h3>
                          <p className="text-xs text-[#5C534B]">
                            {[
                              review.guestLocation,
                              formatReviewDate(review.createdAt),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {review.visitContext && (
                            <Badge variant="default">{review.visitContext}</Badge>
                          )}
                          {review.isFeatured && (
                            <Badge variant="sage">Featured</Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {review.rating !== null && (
                        <div
                          className="flex items-center gap-1"
                          aria-label={`Rated ${review.rating} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= (review.rating ?? 0)
                                  ? "fill-[#A44A3F] text-[#A44A3F]"
                                  : "text-[#D5C8B6]"
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      )}
                      <blockquote className="whitespace-pre-line text-sm leading-relaxed text-[#2A2A2A] sm:text-base">
                        {review.comment}
                      </blockquote>
                    </CardContent>
                  </Card>
                ))}

                {totalPages > 1 && (
                  <nav
                    aria-label="Reviews pagination"
                    className="flex items-center justify-center gap-3 pt-2"
                  >
                    {page > 1 ? (
                      <Link
                        href={`/reviews?page=${page - 1}`}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#D5C8B6] bg-[#FAF6F0] px-4 text-sm font-medium text-[#4A3728] hover:border-[#4A3728]"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Previous</span>
                      </Link>
                    ) : (
                      <span className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#E6DDD0] bg-[#FAF6F0]/60 px-4 text-sm font-medium text-[#5C534B]/60">
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Previous</span>
                      </span>
                    )}

                    <span className="text-sm text-[#5C534B]">
                      Page {page} of {totalPages}
                    </span>

                    {page < totalPages ? (
                      <Link
                        href={`/reviews?page=${page + 1}`}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#D5C8B6] bg-[#FAF6F0] px-4 text-sm font-medium text-[#4A3728] hover:border-[#4A3728]"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[#E6DDD0] bg-[#FAF6F0]/60 px-4 text-sm font-medium text-[#5C534B]/60">
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                  </nav>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <ReviewForm />
          </div>
        </div>
      </section>
    </div>
  );
}
