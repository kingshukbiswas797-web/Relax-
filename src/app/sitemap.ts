import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/menu", changeFrequency: "weekly", priority: 0.9 },
  { path: "/dining", changeFrequency: "weekly", priority: 0.9 },
  { path: "/rooms", changeFrequency: "weekly", priority: 0.9 },
  { path: "/bar-social", changeFrequency: "monthly", priority: 0.7 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.8 },
  { path: "/reviews", changeFrequency: "weekly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  let lastUpdated = new Date();

  try {
    const latestBusiness = await prisma.businessInformation.findUnique({
      where: { singletonKey: "default" },
      select: { updatedAt: true },
    });
    if (latestBusiness?.updatedAt) {
      lastUpdated = latestBusiness.updatedAt;
    }
  } catch {
    // Graceful offline-DB fallback so `next build` succeeds without a running database
  }

  return STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: lastUpdated,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
