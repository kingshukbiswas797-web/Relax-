import Link from "next/link";
import {
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquareQuote,
  Phone,
  Star,
  Tag,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SlotImage,
  buttonVariants,
} from "@/components/ui";
import { isValidImageSlotKey, type ImageSlotKey, type ResolvedImageSlot } from "@/lib/image-slots";
import type {
  PublicBusinessInfo,
  PublicGalleryItem,
  PublicPromotion,
  PublicTestimonial,
} from "./public-types";

export interface GalleryAndReviewsSectionProps {
  galleryPreview: PublicGalleryItem[];
  gallerySlot: ResolvedImageSlot;
  testimonials: PublicTestimonial[];
  promotions: PublicPromotion[];
  businessInfo: PublicBusinessInfo;
}

function mapAspectRatio(
  ratio: string
): "16:9" | "4:3" | "16:10" | "1:1" | "3:2" {
  switch (ratio) {
    case "16:9":
    case "4:3":
    case "16:10":
    case "1:1":
    case "3:2":
      return ratio;
    default:
      return "4:3";
  }
}

export function GalleryAndReviewsSection({
  galleryPreview,
  gallerySlot,
  testimonials,
  promotions,
  businessInfo,
}: GalleryAndReviewsSectionProps) {
  return (
    <>
      {promotions.length > 0 && (
        <section
          aria-labelledby="promotions-heading"
          className="border-b border-[#E6DDD0] bg-[#FAF6F0] py-12 sm:py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-center gap-2.5">
              <Tag className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
              <h2
                id="promotions-heading"
                className="font-serif text-3xl font-semibold text-[#4A3728]"
              >
                Seasonal Highlights &amp; Updates
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {promotions.map((promo) => (
                <Card key={promo.id} elevated className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {promo.badgeText && (
                        <Badge variant="rust">{promo.badgeText}</Badge>
                      )}
                      <Badge variant="outline">{promo.promotionType}</Badge>
                    </div>
                    <CardTitle>{promo.title}</CardTitle>
                    {promo.subtitle && (
                      <p className="text-sm font-medium text-[#4B5941]">
                        {promo.subtitle}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <CardDescription>{promo.description}</CardDescription>
                    {promo.ctaHref && promo.ctaLabel && (
                      <Link
                        href={promo.ctaHref}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        {promo.ctaLabel}
                      </Link>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      <section
        aria-labelledby="gallery-preview-heading"
        className="border-b border-[#E6DDD0] bg-[#F5EFE6] py-14 sm:py-18 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <h2
                id="gallery-preview-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
              >
                A Glimpse Inside Relax
              </h2>
              <p className="text-base leading-relaxed text-[#5C534B]">
                Explore our culinary presentations, climate-controlled AC dining
                halls, private cottages, open garden lawn, and family AC rooms.
              </p>
            </div>
            <Link
              href="/gallery"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              View Full Gallery
            </Link>
          </div>

          {galleryPreview.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="Gallery visuals are managed in the CMS"
                description="Photos across all 9 property and culinary categories appear on the Gallery page once uploaded."
                icon={<Camera className="h-5 w-5" aria-hidden="true" />}
                action={
                  <Link
                    href="/gallery"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Open Gallery
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {galleryPreview.map((item) => {
                const slotKey: ImageSlotKey =
                  item.imageSlotKey && isValidImageSlotKey(item.imageSlotKey)
                    ? item.imageSlotKey
                    : "gallery";

                return (
                  <Link
                    key={item.id}
                    href={`/gallery?category=${encodeURIComponent(item.category)}`}
                    className="group overflow-hidden rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] transition-colors hover:border-[#4A3728]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F]"
                  >
                    <SlotImage
                      slotKey={slotKey}
                      src={item.imageUrl || gallerySlot.imageUrl}
                      alt={item.altText}
                      aspectRatio={mapAspectRatio(item.aspectRatio)}
                      imgClassName="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="p-4">
                      <h3 className="font-serif text-lg font-semibold text-[#4A3728]">
                        {item.title}
                      </h3>
                      {item.caption && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C534B]">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="reviews-preview-heading"
        className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 py-14 sm:py-18 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <h2
                id="reviews-preview-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl"
              >
                Guest Voices &amp; Experiences
              </h2>
              <p className="text-base leading-relaxed text-[#5C534B]">
                Every published review comes directly from guests and is
                moderated by the Relax team for authenticity.
              </p>
            </div>
            <Link
              href="/reviews"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              {testimonials.length > 0 ? "Read & Share Reviews" : "Share Your Review"}
            </Link>
          </div>

          {testimonials.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="Be the first guest to share a review"
                description="We publish only real guest feedback submitted on our Reviews page and approved by our staff. No placeholder or invented reviews are displayed."
                icon={
                  <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
                }
                action={
                  <Link
                    href="/reviews#submit-review"
                    className={buttonVariants({ variant: "primary", size: "md" })}
                  >
                    Write a Guest Review
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((review) => (
                <Card key={review.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    {review.rating !== null && (
                      <div
                        className="mb-2 flex items-center gap-1 text-[#A44A3F]"
                        aria-label={`Rated ${review.rating} out of 5`}
                      >
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            className={`h-4 w-4 ${
                              idx < (review.rating ?? 0)
                                ? "fill-[#A44A3F] text-[#A44A3F]"
                                : "text-[#D5C8B6]"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    )}
                    <CardTitle>{review.guestName}</CardTitle>
                    {(review.guestLocation || review.visitContext) && (
                      <p className="text-xs text-[#4B5941]">
                        {[review.visitContext, review.guestLocation]
                          .filter(Boolean)
                          .join(" — ")}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <blockquote className="text-sm leading-relaxed text-[#2A2A2A]">
                      &ldquo;{review.comment}&rdquo;
                    </blockquote>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="tehatta-location-heading"
        className="bg-[#F5EFE6] py-14 sm:py-18 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-[#D5C8B6] bg-[#FAF6F0] p-6 shadow-[0_8px_28px_rgba(74,55,40,0.05)] sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <h2
                  id="tehatta-location-heading"
                  className="font-serif text-3xl font-semibold text-[#4A3728] sm:text-4xl"
                >
                  Visit {businessInfo.name} in {businessInfo.locality}
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-[#5C534B]">
                  Whether you are planning a family biryani dinner, an evening
                  at our garden lawn, or an overnight AC stay in Nadia district,
                  reach out to confirm seating or room availability.
                </p>

                <dl className="grid gap-4 pt-2 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <MapPin
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#A44A3F]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs font-medium text-[#5C534B]">
                        Address
                      </dt>
                      <dd className="text-sm font-medium text-[#4A3728]">
                        {businessInfo.addressLine}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#4B5941]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs font-medium text-[#5C534B]">
                        Opening Hours
                      </dt>
                      <dd className="text-sm font-medium text-[#4A3728]">
                        {businessInfo.openingHoursSummary ||
                          "Hours to be confirmed in CMS"}
                      </dd>
                    </div>
                  </div>

                  {businessInfo.phonePrimary && (
                    <div className="flex items-start gap-3">
                      <Phone
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#4A3728]"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-xs font-medium text-[#5C534B]">
                          Direct Telephone
                        </dt>
                        <dd className="text-sm font-medium text-[#4A3728]">
                          <a
                            href={`tel:${businessInfo.phonePrimary.replace(/\s+/g, "")}`}
                            className="hover:underline underline-offset-4"
                          >
                            {businessInfo.phonePrimary}
                          </a>
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
                <div className="flex w-full flex-col gap-3 sm:max-w-sm">
                  <Link
                    href="/contact"
                    className={buttonVariants({
                      variant: "primary",
                      size: "lg",
                      className: "w-full",
                    })}
                  >
                    Contact &amp; Directions
                  </Link>
                  <Link
                    href="/dining#reserve-table"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className: "w-full",
                    })}
                  >
                    Send Table Reservation Enquiry
                  </Link>
                  {businessInfo.googleMapsUrl && (
                    <a
                      href={businessInfo.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "ghost",
                        size: "md",
                        className: "w-full",
                      })}
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
