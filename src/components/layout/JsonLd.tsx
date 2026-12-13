import * as React from "react";

export interface JsonLdBusinessData {
  name: string;
  tagline: string;
  storySummary: string;
  addressLine: string;
  locality: string;
  district: string;
  state: string;
  country: string;
  postalCode?: string | null;
  phonePrimary?: string | null;
  emailPublic?: string | null;
  openingHoursSummary?: string | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface JsonLdProps {
  siteUrl: string;
  businessInfo: JsonLdBusinessData;
  socialUrls?: string[];
}

export function JsonLd({ siteUrl, businessInfo, socialUrls = [] }: JsonLdProps) {
  const normalizedSiteUrl = siteUrl.replace(/\/+$/, "");

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "LodgingBusiness"],
    name: businessInfo.name,
    description: businessInfo.storySummary || businessInfo.tagline,
    url: normalizedSiteUrl,
    servesCuisine: ["Indian", "Biryani", "Tandoor", "Chinese"],
    address: {
      "@type": "PostalAddress",
      streetAddress: businessInfo.addressLine,
      addressLocality: businessInfo.locality,
      addressRegion: businessInfo.state,
      addressCountry: businessInfo.country || "IN",
      ...(businessInfo.postalCode ? { postalCode: businessInfo.postalCode } : {}),
    },
  };

  if (businessInfo.phonePrimary) {
    schema.telephone = businessInfo.phonePrimary;
  }
  if (businessInfo.emailPublic) {
    schema.email = businessInfo.emailPublic;
  }
  if (businessInfo.openingHoursSummary) {
    schema.openingHours = businessInfo.openingHoursSummary;
  }
  if (businessInfo.googleMapsUrl) {
    schema.hasMap = businessInfo.googleMapsUrl;
  }
  if (
    typeof businessInfo.latitude === "number" &&
    typeof businessInfo.longitude === "number"
  ) {
    schema.geo = {
      "@type": "GeoCoordinates",
      latitude: businessInfo.latitude,
      longitude: businessInfo.longitude,
    };
  }
  if (socialUrls.length > 0) {
    schema.sameAs = socialUrls;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
      }}
    />
  );
}
