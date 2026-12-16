import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  buildWhatsAppHref,
  DIETARY_LABELS,
  formatPaiseToInr,
} from "@/components/forms/form-utils";
import {
  BarSocialTeaser,
  BiryaniSpotlight,
  DiningSpacesPreview,
  GalleryAndReviewsSection,
  HomeHero,
  PromotionsStrip,
  RoomsPreview,
} from "@/components/sections";
import { getHomePageData } from "@/components/sections/public-data";
import { Badge, Card, CardContent, SlotImage } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Relax | Restaurant, Dining Spaces & Family AC Stays in Tehatta",
  description:
    "Discover Relax in Tehatta, Nadia, West Bengal—multi-cuisine family dining, signature dum biryani, AC & cottage dining, open garden lawn, social lounge, and family AC rooms.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const result = await getHomePageData();
  const {
    businessInfo,
    socialLinks,
    heroContent,
    homepageSections,
    barSocialConfig,
    imageSlotOverrides,
    biryaniItems,
    featuredCategories,
    recommendedItems,
    diningAreas,
    rooms,
    activePromotions,
    featuredGallery,
    approvedReviews,
    reviewStats,
  } = result.data;

  const coreFoodCategories = featuredCategories
    .filter((cat) => cat.slug !== "special-recommendations")
    .slice(0, 6);

  const addressParts = [
    businessInfo.addressLine,
    businessInfo.locality,
    businessInfo.district,
    businessInfo.state,
    businessInfo.country,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  const fullAddress =
    addressParts.join(", ") +
    (businessInfo.postalCode ? ` - ${businessInfo.postalCode}` : "");

  const whatsappHref = buildWhatsAppHref(
    businessInfo.whatsappNumber,
    `Hello ${businessInfo.businessName}, I would like to enquire about dining or accommodation in ${businessInfo.locality}.`
  );

  return (
    <div className="bg-[#F5EFE6]">
      <HomeHero
        heroContent={heroContent}
        businessInfo={businessInfo}
        imageSlotOverrides={imageSlotOverrides}
      />

      {/* Editorial Intro */}
      <section className="border-b border-[#4A3728]/15 bg-[#FAF6F0] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <Badge variant="oat">Welcome to {businessInfo.businessName}</Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                {businessInfo.tagline ||
                  "Modern Rustic Hospitality in the Heart of Tehatta"}
              </h2>
              <p className="max-w-2xl text-base leading-relaxed text-[#2A2A2A]/85">
                {businessInfo.shortIntro ||
                  "A welcoming multi-space destination in Tehatta, West Bengal bringing together multi-cuisine family dining, signature biryani, tranquil cottage and garden seating, a calm social lounge, and family AC accommodation."}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/about"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-4 py-2 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
                >
                  <span>Our Story &amp; Grounds</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/dining#reserve"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-4 py-2 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                >
                  <span>Request a Table</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6] p-1.5">
                <SlotImage
                  slotKey="exterior"
                  overrides={imageSlotOverrides}
                  aspectRatio="4:3"
                  roundedClassName="rounded-lg"
                />
              </div>
              <div className="overflow-hidden rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6] p-1.5">
                <SlotImage
                  slotKey="interiors"
                  overrides={imageSlotOverrides}
                  aspectRatio="4:3"
                  roundedClassName="rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Biryani Spotlight */}
      <BiryaniSpotlight
        title={homepageSections.biryaniSpotlightTitle}
        subtitle={homepageSections.biryaniSpotlightSubtitle}
        items={biryaniItems}
        imageSlotOverrides={imageSlotOverrides}
      />

      {/* 6 Food Categories & Recommendations */}
      <section className="border-b border-[#4A3728]/15 bg-[#F5EFE6] py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <Badge variant="oat">
                <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                Multi-Cuisine Kitchen
              </Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                Six Kitchen Chapters &amp; House Favourites
              </h2>
              <p className="text-base leading-relaxed text-[#2A2A2A]/85">
                From slow-cooked Indian curries and clay-oven tandoor grills to
                Indo-Chinese wok dishes, pizzas, burgers, and dum biryani.
              </p>
            </div>
            <Link
              href="/menu"
              className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-lg bg-[#4A3728] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#3A2B1F] md:self-auto"
            >
              <span>Browse Complete Menu</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {coreFoodCategories.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {coreFoodCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/menu?category=${encodeURIComponent(cat.slug)}`}
                  className="group block overflow-hidden rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0] transition-colors hover:border-[#A44A3F]/45"
                >
                  <SlotImage
                    slotKey={cat.slotKey || `category_${cat.slug}`}
                    overrides={imageSlotOverrides}
                    src={cat.imageUrl}
                    alt={cat.imageAlt || cat.name}
                    aspectRatio="4:3"
                    roundedClassName="rounded-none"
                  />
                  <div className="space-y-2 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-2xl font-semibold text-[#4A3728] group-hover:text-[#A44A3F]">
                        {cat.name}
                      </h3>
                      <span className="text-xs font-medium text-[#4A3728]/70">
                        {cat.itemCount} dish{cat.itemCount === 1 ? "" : "es"}
                      </span>
                    </div>
                    {cat.description ? (
                      <p className="line-clamp-2 text-sm leading-relaxed text-[#2A2A2A]/80">
                        {cat.description}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          ) : null}

          {recommendedItems.length > 0 ? (
            <div className="space-y-4 rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
                  <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
                    Kitchen Recommendations
                  </h3>
                </div>
                <Link
                  href="/menu?category=special-recommendations"
                  className="text-xs font-semibold text-[#A44A3F] hover:underline"
                >
                  View Special Recommendations
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recommendedItems.slice(0, 6).map((item) => {
                  const dietary = DIETARY_LABELS[item.dietaryType];
                  const priceLabel =
                    item.priceDisplayLabel ||
                    formatPaiseToInr(
                      item.priceInPaise,
                      "Price available on request"
                    );
                  return (
                    <Card key={item.id} tone="oat">
                      <CardContent className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={dietary.badgeVariant}>
                            {dietary.label}
                          </Badge>
                          <span className="text-xs font-medium text-[#4A3728]/70">
                            {item.categoryName}
                          </span>
                        </div>
                        <p className="font-serif text-xl font-semibold text-[#4A3728]">
                          {item.name}
                        </p>
                        <p className="text-xs font-semibold text-[#2A2A2A]/75">
                          {priceLabel}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Active Promotions Strip (renders strictly when >= 1 active promo exists) */}
      <PromotionsStrip
        promotions={activePromotions}
        visible={homepageSections.showPromotionsStrip}
      />

      {/* 5 Dining Spaces + Garden & Lawn Highlight */}
      <DiningSpacesPreview
        title={homepageSections.diningSectionTitle}
        subtitle={homepageSections.diningSectionSubtitle}
        diningAreas={diningAreas}
        imageSlotOverrides={imageSlotOverrides}
      />

      {/* Accommodation Preview */}
      <RoomsPreview
        title={homepageSections.roomsSectionTitle}
        subtitle={homepageSections.roomsSectionSubtitle}
        rooms={rooms}
        imageSlotOverrides={imageSlotOverrides}
      />

      {/* Bar & Social Teaser */}
      <BarSocialTeaser
        barSocialConfig={barSocialConfig}
        businessInfo={businessInfo}
        imageSlotOverrides={imageSlotOverrides}
      />

      {/* Gallery Lightbox Preview & Authentic Guest Reviews */}
      <GalleryAndReviewsSection
        featuredGallery={featuredGallery}
        approvedReviews={approvedReviews}
        reviewStats={reviewStats}
        imageSlotOverrides={imageSlotOverrides}
        showReviewsSection={homepageSections.showReviewsSection}
      />

      {/* Tehatta Contact & Location Block */}
      <section className="bg-[#FAF6F0] py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-2xl border border-[#4A3728]/20 bg-[#F5EFE6] p-6 sm:p-8 lg:grid-cols-12 lg:p-10">
            <div className="space-y-5 lg:col-span-7">
              <Badge variant="rust">Visit Relax</Badge>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#4A3728] sm:text-4xl">
                Find Us in {businessInfo.locality}, {businessInfo.state}
              </h2>
              <div className="space-y-3 text-sm text-[#2A2A2A]/85">
                <p className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#A44A3F]"
                    aria-hidden="true"
                  />
                  <span>{fullAddress}</span>
                </p>

                {businessInfo.primaryPhone ? (
                  <p className="flex items-center gap-2.5">
                    <Phone
                      className="h-4 w-4 shrink-0 text-[#4A3728]"
                      aria-hidden="true"
                    />
                    <a
                      href={`tel:${businessInfo.primaryPhone}`}
                      className="font-medium text-[#4A3728] hover:underline"
                    >
                      {businessInfo.primaryPhone}
                    </a>
                  </p>
                ) : null}

                {businessInfo.publicEmail ? (
                  <p className="flex items-center gap-2.5">
                    <Mail
                      className="h-4 w-4 shrink-0 text-[#4A3728]"
                      aria-hidden="true"
                    />
                    <a
                      href={`mailto:${businessInfo.publicEmail}`}
                      className="font-medium text-[#4A3728] hover:underline"
                    >
                      {businessInfo.publicEmail}
                    </a>
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
                >
                  <span>Contact &amp; Directions</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#7B8B6F] bg-[#7B8B6F]/15 px-5 py-2.5 text-sm font-medium text-[#2A2A2A] transition-colors hover:bg-[#7B8B6F]/25"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                ) : null}

                {businessInfo.googleMapsUrl ? (
                  <a
                    href={businessInfo.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-5 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-semibold text-[#4A3728]">
                  Opening Hours
                </h3>
              </div>

              {businessInfo.openingHours.length > 0 ? (
                <ul className="space-y-2 text-sm text-[#2A2A2A]/85">
                  {businessInfo.openingHours.map((entry, idx) => (
                    <li
                      key={`${entry.label}-${idx}`}
                      className="flex items-center justify-between gap-3 border-b border-[#4A3728]/10 pb-2 last:border-b-0 last:pb-0"
                    >
                      <span className="font-medium text-[#4A3728]">
                        {entry.label}
                      </span>
                      <span>{entry.isClosed ? "Closed" : entry.hours}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-[#2A2A2A]/75">
                  Opening hours and seasonal schedules are updated directly in
                  the Relax CMS. Reach out through our enquiry form for table or
                  stay timings.
                </p>
              )}

              {socialLinks.length > 0 ? (
                <div className="flex flex-wrap gap-2 border-t border-[#4A3728]/10 pt-3">
                  {socialLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center rounded-full border border-[#4A3728]/25 px-3 py-1 text-xs font-medium text-[#4A3728] hover:bg-[#4A3728]/8"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
