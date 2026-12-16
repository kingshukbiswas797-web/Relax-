import type {
  PublicBusinessInfo,
  PublicReviewStats,
  PublicSocialLink,
} from "@/components/sections/public-types";

export interface JsonLdProps {
  businessInfo: PublicBusinessInfo;
  siteUrl: string;
  socialLinks?: PublicSocialLink[];
  reviewStats?: PublicReviewStats;
}

export function JsonLd({
  businessInfo,
  siteUrl,
  socialLinks = [],
  reviewStats,
}: JsonLdProps) {
  const address: Record<string, string> = {
    "@type": "PostalAddress",
    addressLocality: businessInfo.locality || "Tehatta",
    addressRegion: businessInfo.state || "West Bengal",
    addressCountry: "IN",
  };

  if (businessInfo.addressLine) {
    address.streetAddress = businessInfo.addressLine;
  }
  if (businessInfo.postalCode) {
    address.postalCode = businessInfo.postalCode;
  }

  const sameAs = socialLinks
    .map((l) => l.url)
    .filter((u): u is string => Boolean(u && u.startsWith("http")));

  const baseEntity: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "LodgingBusiness"],
    "@id": `${siteUrl}/#hospitality`,
    name: businessInfo.businessName || "Relax",
    url: siteUrl,
    description:
      businessInfo.shortIntro ||
      "Multi-cuisine dining, signature biryani, indoor/cottage/garden spaces, social lounge, and family AC accommodation in Tehatta, West Bengal.",
    address,
    servesCuisine: ["Indian", "Tandoor", "Chinese", "Biryani", "Pizza", "Burgers"],
  };

  if (businessInfo.primaryPhone) {
    baseEntity.telephone = businessInfo.primaryPhone;
  }
  if (businessInfo.publicEmail) {
    baseEntity.email = businessInfo.publicEmail;
  }
  if (businessInfo.googleMapsUrl) {
    baseEntity.hasMap = businessInfo.googleMapsUrl;
  }
  if (
    typeof businessInfo.latitude === "number" &&
    typeof businessInfo.longitude === "number"
  ) {
    baseEntity.geo = {
      "@type": "GeoCoordinates",
      latitude: businessInfo.latitude,
      longitude: businessInfo.longitude,
    };
  }
  if (sameAs.length > 0) {
    baseEntity.sameAs = sameAs;
  }
  if (
    reviewStats &&
    reviewStats.totalApproved > 0 &&
    reviewStats.averageRating !== null
  ) {
    baseEntity.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: reviewStats.averageRating,
      reviewCount: reviewStats.totalApproved,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const safeJson = JSON.stringify(baseEntity).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
