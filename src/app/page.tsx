import type { Metadata } from "next";
import {
  BarSocialTeaser,
  BiryaniSpotlight,
  DiningSpacesPreview,
  GalleryAndReviewsSection,
  HomeHero,
  RoomsPreview,
  loadHomePageData,
} from "@/components/sections";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Relax — Restaurant, Dining, Bar & Family Stays in Tehatta",
  },
  description:
    "Discover Relax in Tehatta, Nadia, West Bengal: signature slow-cooked dum biryani, AC & cottage dining, garden lawn, evening social lounge, and family AC rooms.",
};

export default async function HomePage() {
  const data = await loadHomePageData();

  return (
    <>
      <HomeHero
        businessInfo={data.businessInfo}
        homepageSections={data.homepageSections}
        heroSlot={data.imageSlots.hero}
      />

      <BiryaniSpotlight
        homepageSections={data.homepageSections}
        biryaniSlot={data.imageSlots.signature_biryani}
        featuredDishes={data.featuredDishes}
      />

      <DiningSpacesPreview
        homepageSections={data.homepageSections}
        diningAreas={data.diningAreas}
        imageSlots={data.imageSlots}
      />

      <RoomsPreview
        homepageSections={data.homepageSections}
        rooms={data.rooms}
        roomsSlot={data.imageSlots.rooms}
      />

      <BarSocialTeaser
        businessInfo={data.businessInfo}
        barSlot={data.imageSlots.bar_social}
      />

      <GalleryAndReviewsSection
        galleryPreview={data.galleryPreview}
        gallerySlot={data.imageSlots.gallery}
        testimonials={data.testimonials}
        promotions={data.promotions}
        businessInfo={data.businessInfo}
      />
    </>
  );
}
