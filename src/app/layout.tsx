import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./globals.css";
import { Footer, Header, JsonLd, MobileBottomNav, SkipLink } from "@/components/layout";
import { getPublicLayoutData } from "@/components/sections/public-data";
import { ToastProvider } from "@/components/ui";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4A3728",
};

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const layoutResult = await getPublicLayoutData();
  const { seoGlobal, businessInfo } = layoutResult.data;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: seoGlobal.siteTitle,
      template: seoGlobal.titleTemplate,
    },
    description: seoGlobal.defaultDescription,
    applicationName: businessInfo.businessName,
    icons: {
      icon: "/icon.svg",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: `${businessInfo.businessName}, ${businessInfo.locality}`,
      title: seoGlobal.siteTitle,
      description: seoGlobal.defaultDescription,
      url: siteUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteUrl = getSiteUrl();
  const layoutResult = await getPublicLayoutData();
  const { businessInfo, socialLinks, reviewStats } = layoutResult.data;

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F5EFE6] text-[#2A2A2A] font-sans antialiased">
        <ToastProvider>
          <SkipLink />
          <Header
            businessName={businessInfo.businessName}
            locality={businessInfo.locality}
          />
          <main
            id="main-content"
            className="min-h-[65vh] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
          >
            {children}
          </main>
          <Footer businessInfo={businessInfo} socialLinks={socialLinks} />
          <MobileBottomNav />
          <JsonLd
            businessInfo={businessInfo}
            siteUrl={siteUrl}
            socialLinks={socialLinks}
            reviewStats={reviewStats}
          />
        </ToastProvider>
      </body>
    </html>
  );
}
