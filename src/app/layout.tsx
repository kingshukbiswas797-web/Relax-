import type { Metadata } from "next";
import localFont from "next/font/local";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { Footer, Header, JsonLd, SkipLink } from "@/components/layout";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const dynamic = "force-dynamic";

const cormorant = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2",
      weight: "600",
      style: "italic",
    },
    {
      path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-dm-sans",
  display: "swap",
});

const FALLBACK_BUSINESS = {
  name: "Relax",
  tagline: "Dining, Cottages, Garden & Family Stays in Tehatta",
  storySummary:
    "Relax brings together slow-cooked culinary traditions, five distinct dining spaces—from climate-controlled AC halls to private cottages and an open lawn—and comfortable family AC accommodation in Tehatta, Nadia, West Bengal.",
  addressLine: "Tehatta, Nadia, West Bengal (Exact landmark editable in CMS)",
  locality: "Tehatta",
  district: "Nadia",
  state: "West Bengal",
  country: "India",
  postalCode: null as string | null,
  phonePrimary: null as string | null,
  whatsappNumber: null as string | null,
  emailPublic: null as string | null,
  openingHoursSummary: null as string | null,
  googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
  latitude: null as number | null,
  longitude: null as number | null,
};

const FALLBACK_SEO = {
  siteName: "Relax — Restaurant, Dining, Bar & Family Stays in Tehatta",
  defaultDescription:
    "Discover Relax in Tehatta, Nadia, West Bengal: signature dum biryani, AC & cottage dining, garden lawn, evening social lounge, and family AC rooms.",
};

async function loadLayoutData() {
  try {
    const [business, socialLinks, seoSetting] = await Promise.all([
      prisma.businessInformation.findUnique({ where: { id: "primary" } }),
      prisma.socialLink.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.websiteSetting.findUnique({
        where: { key: "seo.defaults" },
      }),
    ]);

    const seoJson =
      seoSetting?.isPublic &&
      seoSetting.valueJson &&
      typeof seoSetting.valueJson === "object" &&
      !Array.isArray(seoSetting.valueJson)
        ? (seoSetting.valueJson as Record<string, unknown>)
        : {};

    return {
      businessInfo: business ?? FALLBACK_BUSINESS,
      socialLinks: socialLinks.map((s) => ({
        id: s.id,
        platform: s.platform,
        label: s.label,
        url: s.url,
      })),
      seo: {
        siteName:
          typeof seoJson.siteName === "string" && seoJson.siteName.trim()
            ? seoJson.siteName.trim()
            : FALLBACK_SEO.siteName,
        defaultDescription:
          typeof seoJson.defaultDescription === "string" &&
          seoJson.defaultDescription.trim()
            ? seoJson.defaultDescription.trim()
            : FALLBACK_SEO.defaultDescription,
      },
    };
  } catch {
    return {
      businessInfo: FALLBACK_BUSINESS,
      socialLinks: [],
      seo: FALLBACK_SEO,
    };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { seo, businessInfo } = await loadLayoutData();
  const { NEXT_PUBLIC_SITE_URL } = getEnv();

  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(NEXT_PUBLIC_SITE_URL);
  } catch {
    metadataBase = undefined;
  }

  return {
    metadataBase,
    title: {
      default: seo.siteName,
      template: `%s | ${businessInfo.name}, ${businessInfo.locality}`,
    },
    description: seo.defaultDescription,
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: businessInfo.name,
      title: seo.siteName,
      description: seo.defaultDescription,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { businessInfo, socialLinks } = await loadLayoutData();
  const { NEXT_PUBLIC_SITE_URL } = getEnv();

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${dmSans.variable}`}
    >
      <body className="min-h-screen bg-[#F5EFE6] text-[#2A2A2A] antialiased">
        <ToastProvider>
          <SkipLink />
          <div className="flex min-h-screen flex-col">
            <Header
              brandName={businessInfo.name}
              localityLabel={`${businessInfo.locality}, ${businessInfo.district}`}
            />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer businessInfo={businessInfo} socialLinks={socialLinks} />
          </div>
          <JsonLd
            siteUrl={NEXT_PUBLIC_SITE_URL}
            businessInfo={businessInfo}
            socialUrls={socialLinks.map((s) => s.url)}
          />
        </ToastProvider>
      </body>
    </html>
  );
}
