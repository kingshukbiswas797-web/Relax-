import type { Metadata } from "next";
import { ReviewForm } from "@/components/forms";
import { PageHeader } from "@/components/layout";
import { ReviewsCatalogClient } from "@/components/sections";
import { getReviewsPageData } from "@/components/sections/public-data";
import { Badge, ErrorState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guest Reviews & Testimonials",
  description:
    "Read moderated guest reviews of Relax in Tehatta and share your own dining or stay feedback for moderation review.",
  alternates: {
    canonical: "/reviews",
  },
};

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawPage = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) : 1;

  const result = await getReviewsPageData({
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize: 6,
  });

  return (
    <div className="bg-[#F5EFE6]">
      <PageHeader
        eyebrow="Authentic Guest Voices"
        title="Reviews & Testimonials"
        description="Every published review comes from a real Relax visitor and passes team moderation. Aggregate ratings are calculated strictly from approved reviews."
        action={
          <a
            href="#submit-review"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            Share Your Review
          </a>
        }
      />

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!result.ok ? (
          <ErrorState
            title="Unable to load guest reviews"
            description={
              result.error ||
              "Published reviews could not be retrieved right now."
            }
          />
        ) : (
          <ReviewsCatalogClient initialData={result.data} />
        )}

        <section
          id="submit-review"
          className="scroll-mt-24 rounded-2xl border border-[#4A3728]/20 bg-[#FAF6F0] p-6 sm:p-8 lg:p-10"
        >
          <div className="mb-6 max-w-2xl space-y-2">
            <Badge variant="sage">Moderated Guest Submission</Badge>
            <h2 className="font-serif text-3xl font-semibold text-[#4A3728]">
              Share Your Experience at Relax
            </h2>
            <p className="text-sm leading-relaxed text-[#2A2A2A]/80">
              Your feedback helps our Tehatta kitchen and hospitality team
              improve. New submissions enter moderation review before being
              published publicly.
            </p>
          </div>

          <ReviewForm />
        </section>
      </div>
    </div>
  );
}
