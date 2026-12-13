import type { Metadata } from "next";
import Link from "next/link";
import type { GalleryCategory, Prisma } from "@prisma/client";
import { GalleryBrowser, type GalleryImageItem } from "@/components/gallery";
import { PageHeader } from "@/components/layout";
import { buttonVariants } from "@/components/ui";
import { prisma } from "@/lib/db";
import { GALLERY_CATEGORIES } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Photo Gallery",
  description:
    "Browse visuals of Relax in Tehatta across Food, Biryani, Restaurant Interiors, AC Dining, Cottage Seating, Garden, Lawn, Rooms, and Exterior.",
};

const PAGE_LIMIT = 12;

function parseCategoryParam(raw?: string): GalleryCategory | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  return (GALLERY_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as GalleryCategory)
    : null;
}

async function loadInitialGallery(category: GalleryCategory | null) {
  try {
    const where: Prisma.GalleryImageWhereInput = {
      isActive: true,
      ...(category ? { category } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.galleryImage.findMany({
        where,
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
        take: PAGE_LIMIT,
        select: {
          id: true,
          title: true,
          altText: true,
          caption: true,
          category: true,
          imageUrl: true,
          imageSlotKey: true,
          aspectRatio: true,
          width: true,
          height: true,
          isFeatured: true,
        },
      }),
      prisma.galleryImage.count({ where }),
    ]);

    return {
      items: items as GalleryImageItem[],
      meta: {
        page: 1,
        limit: PAGE_LIMIT,
        total,
        totalPages: Math.ceil(total / PAGE_LIMIT),
      },
    };
  } catch {
    return {
      items: [] as GalleryImageItem[],
      meta: {
        page: 1,
        limit: PAGE_LIMIT,
        total: 0,
        totalPages: 0,
      },
    };
  }
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const initialCategory = parseCategoryParam(params?.category);
  const { items, meta } = await loadInitialGallery(initialCategory);

  return (
    <div className="pb-16">
      <PageHeader
        title="Photo Gallery"
        description="Explore our dining halls, private cottages, manicured garden and lawn, signature dum biryani, and family AC rooms in Tehatta."
        action={
          <Link
            href="/dining#reserve-table"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Reserve a Table
          </Link>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <GalleryBrowser
          initialItems={items}
          initialMeta={meta}
          initialCategory={initialCategory ?? "ALL"}
        />
      </section>
    </div>
  );
}
