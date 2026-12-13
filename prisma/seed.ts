import fs from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  DietaryType,
  DiningAreaType,
  GalleryCategory,
  PrismaClient,
} from "@prisma/client";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth";
import { getDefaultImageSlotsSetting } from "../src/lib/image-slots";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Ignore optional .env load issues
  }
}

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable";

const pool = new Pool({ connectionString, max: 5 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  console.log("[seed] Starting idempotent R5-compliant seed for Relax, Tehatta...");

  // 1. Admin & Staff accounts
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local").toLowerCase();
  const adminName = process.env.SEED_ADMIN_NAME || "Relax Administrator";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMeAdmin!2026";

  const staffEmail = (process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local").toLowerCase();
  const staffName = process.env.SEED_STAFF_NAME || "Relax Front Desk Staff";
  const staffPassword = process.env.SEED_STAFF_PASSWORD || "ChangeMeStaff!2026";

  const adminUser = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: "ADMIN",
      isActive: true,
      passwordHash: hashPassword(adminPassword),
    },
    create: {
      name: adminName,
      email: adminEmail,
      role: "ADMIN",
      isActive: true,
      passwordHash: hashPassword(adminPassword),
    },
  });

  await prisma.adminUser.upsert({
    where: { email: staffEmail },
    update: {
      name: staffName,
      role: "STAFF",
      isActive: true,
      passwordHash: hashPassword(staffPassword),
    },
    create: {
      name: staffName,
      email: staffEmail,
      role: "STAFF",
      isActive: true,
      passwordHash: hashPassword(staffPassword),
    },
  });

  // 2. Exact 7 Menu Categories
  const categorySeeds = [
    {
      name: "Biryani",
      slug: "biryani",
      description:
        "Our signature slow-cooked dum biryani crafted with fragrant aged basmati, warming whole spices, and tender cuts.",
      displayOrder: 1,
      isFeatured: true,
    },
    {
      name: "Indian",
      slug: "indian",
      description:
        "Comforting regional and North Indian curries, dals, and slow-simmered gravies prepared for family dining.",
      displayOrder: 2,
      isFeatured: false,
    },
    {
      name: "Tandoor",
      slug: "tandoor",
      description:
        "Char-grilled kebabs, tikkas, and freshly baked Indian flatbreads straight from the clay oven.",
      displayOrder: 3,
      isFeatured: false,
    },
    {
      name: "Chinese",
      slug: "chinese",
      description:
        "Wok-tossed Indo-Chinese favourites, crispy starters, noodles, and aromatic fried rice.",
      displayOrder: 4,
      isFeatured: false,
    },
    {
      name: "Pizza",
      slug: "pizza",
      description:
        "Freshly baked thin and classic crust pizzas with garden vegetables and savoury toppings.",
      displayOrder: 5,
      isFeatured: false,
    },
    {
      name: "Burgers",
      slug: "burgers",
      description:
        "House-assembled crispy veg and grilled chicken burgers served warm for casual bites.",
      displayOrder: 6,
      isFeatured: false,
    },
    {
      name: "Special Recommendations",
      slug: "special-recommendations",
      description:
        "Chef-curated house highlights recommended for first-time visitors and celebratory family tables.",
      displayOrder: 7,
      isFeatured: true,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categorySeeds) {
    const record = await prisma.menuCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        displayOrder: cat.displayOrder,
        isFeatured: cat.isFeatured,
        isActive: true,
      },
      create: {
        ...cat,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 3. Representative Menu Items (R5: price MUST remain null until set in CMS)
  const itemSeeds: Array<{
    categorySlug: string;
    name: string;
    slug: string;
    description: string;
    dietaryType: DietaryType;
    isFeatured: boolean;
    isSpecialRecommendation: boolean;
    spiceLevel: string | null;
    tags: string[];
    imageUrl: string;
    imageSlotKey: string;
    displayOrder: number;
  }> = [
    {
      categorySlug: "biryani",
      name: "Relax Signature Chicken Dum Biryani",
      slug: "relax-signature-chicken-dum-biryani",
      description:
        "Fragrant long-grain basmati layered with marinated chicken, saffron milk, caramelised onions, and whole garam masala sealed on slow dum.",
      dietaryType: "NON_VEG",
      isFeatured: true,
      isSpecialRecommendation: true,
      spiceLevel: "Medium",
      tags: ["Signature", "Dum Cooked", "House Favourite"],
      imageUrl: "/placeholders/signature_biryani.svg",
      imageSlotKey: "signature_biryani",
      displayOrder: 1,
    },
    {
      categorySlug: "biryani",
      name: "Royal Mutton Dum Biryani",
      slug: "royal-mutton-dum-biryani",
      description:
        "Succulent slow-braised mutton paired with aromatic basmati, rose water, and traditional Bengali-style spiced potato.",
      dietaryType: "NON_VEG",
      isFeatured: true,
      isSpecialRecommendation: true,
      spiceLevel: "Medium",
      tags: ["Signature", "Chef's Pride"],
      imageUrl: "/placeholders/signature_biryani.svg",
      imageSlotKey: "signature_biryani",
      displayOrder: 2,
    },
    {
      categorySlug: "biryani",
      name: "Subz Handi Dum Biryani",
      slug: "subz-handi-dum-biryani",
      description:
        "Seasonal vegetables, paneer cubes, and aromatic herbs slow-steamed with aged basmati and served with house raita.",
      dietaryType: "VEG",
      isFeatured: true,
      isSpecialRecommendation: false,
      spiceLevel: "Mild",
      tags: ["Vegetarian", "Dum Cooked"],
      imageUrl: "/placeholders/signature_biryani.svg",
      imageSlotKey: "signature_biryani",
      displayOrder: 3,
    },
    {
      categorySlug: "indian",
      name: "Paneer Butter Masala",
      slug: "paneer-butter-masala",
      description:
        "Soft cottage cheese cubes simmered in a velvety tomato-cashew gravy finished with kasuri methi.",
      dietaryType: "VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: "Mild",
      tags: ["Family Classic"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 1,
    },
    {
      categorySlug: "indian",
      name: "Chicken Kosha",
      slug: "chicken-kosha",
      description:
        "Slow-caramelised onion and spice gravy coating tender chicken in classic Bengal comfort style.",
      dietaryType: "NON_VEG",
      isFeatured: true,
      isSpecialRecommendation: false,
      spiceLevel: "Medium",
      tags: ["Regional Favourite"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 2,
    },
    {
      categorySlug: "tandoor",
      name: "Chicken Tikka Kebab",
      slug: "chicken-tikka-kebab",
      description:
        "Boneless chicken morsels marinated in hung curd and smoky spices, roasted over charcoal in the tandoor.",
      dietaryType: "NON_VEG",
      isFeatured: true,
      isSpecialRecommendation: false,
      spiceLevel: "Medium",
      tags: ["Char-Grilled"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 1,
    },
    {
      categorySlug: "tandoor",
      name: "Tandoori Butter Naan",
      slug: "tandoori-butter-naan",
      description:
        "Pillowy leavened flatbread blistered on the clay tandoor wall and brushed with melted butter.",
      dietaryType: "VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: null,
      tags: ["Tandoor Bread"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 2,
    },
    {
      categorySlug: "chinese",
      name: "Chilli Chicken Dry",
      slug: "chilli-chicken-dry",
      description:
        "Crisp chicken tossed over high flame with bell peppers, spring onions, garlic, and savoury soy-chilli glaze.",
      dietaryType: "NON_VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: "Medium-High",
      tags: ["Wok Tossed"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 1,
    },
    {
      categorySlug: "chinese",
      name: "Veg Hakka Noodles",
      slug: "veg-hakka-noodles",
      description:
        "Smoky wok-seared noodles with crisp julienned vegetables, white pepper, and toasted sesame oil.",
      dietaryType: "VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: "Mild",
      tags: ["Vegetarian"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 2,
    },
    {
      categorySlug: "pizza",
      name: "Garden Farmhouse Pizza",
      slug: "garden-farmhouse-pizza",
      description:
        "Hand-stretched crust layered with slow-simmered tomato sauce, mozzarella, roasted peppers, onions, and olives.",
      dietaryType: "VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: "Mild",
      tags: ["Oven Baked"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 1,
    },
    {
      categorySlug: "burgers",
      name: "Relax Crispy Herb Burger",
      slug: "relax-crispy-herb-burger",
      description:
        "Golden vegetable and herb patty with crisp lettuce, house dressing, and toasted sesame bun.",
      dietaryType: "VEG",
      isFeatured: false,
      isSpecialRecommendation: false,
      spiceLevel: "Mild",
      tags: ["Casual Bite"],
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      displayOrder: 1,
    },
    {
      categorySlug: "special-recommendations",
      name: "Relax Family Platter",
      slug: "relax-family-platter",
      description:
        "A curated sharing assortment combining tandoor starters, signature biryani portions, and house accompaniments.",
      dietaryType: "NON_VEG",
      isFeatured: true,
      isSpecialRecommendation: true,
      spiceLevel: "Medium",
      tags: ["Chef Recommendation", "Sharing"],
      imageUrl: "/placeholders/signature_biryani.svg",
      imageSlotKey: "signature_biryani",
      displayOrder: 1,
    },
  ];

  for (const item of itemSeeds) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: {
        categoryId,
        name: item.name,
        description: item.description,
        price: null,
        priceNote: "Price to be updated in CMS",
        currency: "INR",
        imageUrl: item.imageUrl,
        imageSlotKey: item.imageSlotKey,
        isAvailable: true,
        isFeatured: item.isFeatured,
        isSpecialRecommendation: item.isSpecialRecommendation,
        dietaryType: item.dietaryType,
        spiceLevel: item.spiceLevel,
        tags: item.tags,
        displayOrder: item.displayOrder,
      },
      create: {
        categoryId,
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: null,
        priceNote: "Price to be updated in CMS",
        currency: "INR",
        imageUrl: item.imageUrl,
        imageSlotKey: item.imageSlotKey,
        isAvailable: true,
        isFeatured: item.isFeatured,
        isSpecialRecommendation: item.isSpecialRecommendation,
        dietaryType: item.dietaryType,
        spiceLevel: item.spiceLevel,
        tags: item.tags,
        displayOrder: item.displayOrder,
      },
    });
  }

  // 4. Exact 5 Dining Areas (capacity: null until configured in CMS)
  const diningAreaSeeds: Array<{
    name: string;
    slug: string;
    areaType: DiningAreaType;
    description: string;
    seatingNotes: string;
    features: string[];
    imageUrl: string;
    imageSlotKey: string;
    isAc: boolean;
    displayOrder: number;
  }> = [
    {
      name: "AC Dining 1",
      slug: "ac-dining-1",
      areaType: "AC_DINING",
      description:
        "Our primary climate-controlled family dining hall designed with warm timber tones and comfortable seating for everyday meals and weekend gatherings.",
      seatingNotes: "Seating capacity can be configured in the CMS.",
      features: ["Air-Conditioned", "Family Seating", "Full Table Service"],
      imageUrl: "/placeholders/ac_dining.svg",
      imageSlotKey: "ac_dining",
      isAc: true,
      displayOrder: 1,
    },
    {
      name: "AC Dining 2",
      slug: "ac-dining-2",
      areaType: "AC_DINING",
      description:
        "A dedicated secondary air-conditioned hall ideal for extended family dinners, quiet lunches, and small group celebrations.",
      seatingNotes: "Seating capacity can be configured in the CMS.",
      features: ["Air-Conditioned", "Group Friendly", "Quiet Ambience"],
      imageUrl: "/placeholders/ac_dining.svg",
      imageSlotKey: "ac_dining",
      isAc: true,
      displayOrder: 2,
    },
    {
      name: "Indoor Dining 3",
      slug: "indoor-dining-3",
      areaType: "INDOOR_DINING",
      description:
        "An airy, well-ventilated indoor dining space blending rustic brickwork and warm lighting for relaxed casual dining.",
      seatingNotes: "Seating capacity can be configured in the CMS.",
      features: ["Indoor Covered", "Breezy Layout", "Casual Dining"],
      imageUrl: "/placeholders/interiors.svg",
      imageSlotKey: "interiors",
      isAc: false,
      displayOrder: 3,
    },
    {
      name: "Cottage Dining",
      slug: "cottage-dining",
      areaType: "COTTAGE_DINING",
      description:
        "Private rustic-style cottages nestled on the grounds, offering an intimate and unhurried dining setting for families and small groups.",
      seatingNotes: "Cottage seating count can be configured in the CMS.",
      features: ["Semi-Private Cottages", "Rustic Charm", "Unhurried Setting"],
      imageUrl: "/placeholders/cottage_dining.svg",
      imageSlotKey: "cottage_dining",
      isAc: false,
      displayOrder: 4,
    },
    {
      name: "Garden and Lawn",
      slug: "garden-and-lawn",
      areaType: "GARDEN_LAWN",
      description:
        "Open-air manicured lawn and garden seating surrounded by greenery—suited for evening dining under the sky and seasonal family get-togethers.",
      seatingNotes: "Outdoor lawn setup varies with season and weather.",
      features: ["Open-Air Lawn", "Evening Lighting", "Green Surroundings"],
      imageUrl: "/placeholders/garden_lawn.svg",
      imageSlotKey: "garden_lawn",
      isAc: false,
      displayOrder: 5,
    },
  ];

  for (const area of diningAreaSeeds) {
    await prisma.diningArea.upsert({
      where: { slug: area.slug },
      update: {
        name: area.name,
        areaType: area.areaType,
        description: area.description,
        capacity: null,
        seatingNotes: area.seatingNotes,
        features: area.features,
        imageUrl: area.imageUrl,
        imageSlotKey: area.imageSlotKey,
        isAc: area.isAc,
        isActive: true,
        displayOrder: area.displayOrder,
      },
      create: {
        ...area,
        capacity: null,
        isActive: true,
      },
    });
  }

  // 5. Rooms (2 honest AC room templates; NEVER fabricate room counts or prices)
  const roomSeeds = [
    {
      name: "Family AC Room",
      slug: "family-ac-room",
      description:
        "Comfortable air-conditioned family accommodation at Relax, Tehatta, designed for restful overnight stays and peaceful weekend visits with convenient access to all dining spaces.",
      isAc: true,
      bedConfiguration: "Double / Family Bed Setup (Confirmed on enquiry)",
      facilities: [
        "Air Conditioning",
        "En-suite Bathroom",
        "Fresh Linens",
        "On-site Dining Access",
        "Parking Space",
      ],
      photos: ["/placeholders/rooms.svg"],
      imageSlotKey: "rooms",
      priceNote: "Tariff available on enquiry",
      availabilityNote: "Confirmed on enquiry by Relax staff",
      isFeatured: true,
      displayOrder: 1,
    },
    {
      name: "Deluxe AC Family Suite",
      slug: "deluxe-ac-family-suite",
      description:
        "Spacious air-conditioned accommodation suited for families seeking extra comfort and calm surroundings in Tehatta, with attentive hospitality from the Relax team.",
      isAc: true,
      bedConfiguration: "Spacious Family Bedding (Confirmed on enquiry)",
      facilities: [
        "Air Conditioning",
        "Spacious Seating Corner",
        "En-suite Bathroom",
        "Room Dining Support",
        "On-site Parking",
      ],
      photos: ["/placeholders/rooms.svg"],
      imageSlotKey: "rooms",
      priceNote: "Tariff available on enquiry",
      availabilityNote: "Confirmed on enquiry by Relax staff",
      isFeatured: true,
      displayOrder: 2,
    },
  ];

  for (const room of roomSeeds) {
    await prisma.room.upsert({
      where: { slug: room.slug },
      update: {
        name: room.name,
        roomNumber: null,
        description: room.description,
        isAc: room.isAc,
        bedConfiguration: room.bedConfiguration,
        maxOccupancy: null,
        totalUnits: null,
        facilities: room.facilities,
        photos: room.photos,
        imageSlotKey: room.imageSlotKey,
        pricePerNight: null,
        priceNote: room.priceNote,
        isAvailable: true,
        availabilityNote: room.availabilityNote,
        isFeatured: room.isFeatured,
        displayOrder: room.displayOrder,
      },
      create: {
        ...room,
        roomNumber: null,
        maxOccupancy: null,
        totalUnits: null,
        pricePerNight: null,
        isAvailable: true,
      },
    });
  }

  // 6. Gallery Images (All 9 GalleryCategory values using bespoke placeholders)
  const gallerySeeds: Array<{
    id: string;
    title: string;
    altText: string;
    caption: string;
    category: GalleryCategory;
    imageUrl: string;
    imageSlotKey: string;
    aspectRatio: string;
    isFeatured: boolean;
    displayOrder: number;
  }> = [
    {
      id: "seed-gallery-food",
      title: "Culinary Spread at Relax",
      altText: "Prepared dishes from the Relax kitchen — placeholder visual",
      caption: "Freshly prepared multi-cuisine dishes ready for family dining.",
      category: "FOOD",
      imageUrl: "/placeholders/food_categories.svg",
      imageSlotKey: "food_categories",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 1,
    },
    {
      id: "seed-gallery-biryani",
      title: "Signature Dum Biryani",
      altText: "Relax signature dum biryani presentation — placeholder visual",
      caption: "Our signature slow-cooked dum biryani served warm.",
      category: "BIRYANI",
      imageUrl: "/placeholders/signature_biryani.svg",
      imageSlotKey: "signature_biryani",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 2,
    },
    {
      id: "seed-gallery-interiors",
      title: "Indoor Dining 3 & Interiors",
      altText: "Warm rustic indoor dining interior at Relax — placeholder visual",
      caption: "Inviting indoor tables with warm timber and rustic accents.",
      category: "RESTAURANT_INTERIORS",
      imageUrl: "/placeholders/interiors.svg",
      imageSlotKey: "interiors",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 3,
    },
    {
      id: "seed-gallery-ac-dining",
      title: "AC Dining Halls 1 & 2",
      altText: "Climate-controlled family AC dining hall — placeholder visual",
      caption: "Cool, comfortable air-conditioned dining halls for all seasons.",
      category: "AC_DINING",
      imageUrl: "/placeholders/ac_dining.svg",
      imageSlotKey: "ac_dining",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 4,
    },
    {
      id: "seed-gallery-cottage-seating",
      title: "Cottage Seating",
      altText: "Semi-private cottage dining seating at Relax — placeholder visual",
      caption: "Intimate cottage seating crafted for unhurried family meals.",
      category: "COTTAGE_SEATING",
      imageUrl: "/placeholders/cottage_dining.svg",
      imageSlotKey: "cottage_dining",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 5,
    },
    {
      id: "seed-gallery-garden",
      title: "Garden Corners",
      altText: "Landscaped garden pathways at Relax — placeholder visual",
      caption: "Verdant garden corners surrounding the outdoor seating zones.",
      category: "GARDEN",
      imageUrl: "/placeholders/garden_lawn.svg",
      imageSlotKey: "garden_lawn",
      aspectRatio: "16:10",
      isFeatured: false,
      displayOrder: 6,
    },
    {
      id: "seed-gallery-lawn",
      title: "Open-Air Lawn",
      altText: "Evening open-air lawn dining space — placeholder visual",
      caption: "Spacious green lawn prepared for relaxed evening dining.",
      category: "LAWN",
      imageUrl: "/placeholders/garden_lawn.svg",
      imageSlotKey: "garden_lawn",
      aspectRatio: "16:10",
      isFeatured: true,
      displayOrder: 7,
    },
    {
      id: "seed-gallery-rooms",
      title: "Family AC Accommodation",
      altText: "Family AC room accommodation at Relax — placeholder visual",
      caption: "Calm, restful air-conditioned family stay options in Tehatta.",
      category: "ROOMS",
      imageUrl: "/placeholders/rooms.svg",
      imageSlotKey: "rooms",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 8,
    },
    {
      id: "seed-gallery-exterior",
      title: "Relax Property Exterior",
      altText: "Exterior welcome view of Relax in Tehatta — placeholder visual",
      caption: "Welcoming entrance to Relax in Tehatta, Nadia, West Bengal.",
      category: "EXTERIOR",
      imageUrl: "/placeholders/exterior.svg",
      imageSlotKey: "exterior",
      aspectRatio: "4:3",
      isFeatured: true,
      displayOrder: 9,
    },
  ];

  for (const img of gallerySeeds) {
    await prisma.galleryImage.upsert({
      where: { id: img.id },
      update: {
        title: img.title,
        altText: img.altText,
        caption: img.caption,
        category: img.category,
        imageUrl: img.imageUrl,
        imageSlotKey: img.imageSlotKey,
        aspectRatio: img.aspectRatio,
        isFeatured: img.isFeatured,
        isActive: true,
        displayOrder: img.displayOrder,
        uploadedByAdminId: adminUser.id,
      },
      create: {
        ...img,
        isActive: true,
        uploadedByAdminId: adminUser.id,
      },
    });
  }

  // 7. Business Information (Honest R5 defaults — zero fabricated phone/hours/emails)
  await prisma.businessInformation.upsert({
    where: { id: "primary" },
    update: {
      name: "Relax",
      tagline: "Dining, Cottages, Garden & Family Stays in Tehatta",
      storySummary:
        "Relax brings together slow-cooked culinary traditions, five distinct dining spaces—from climate-controlled AC halls to private cottages and an open lawn—and comfortable family AC accommodation in Tehatta, Nadia, West Bengal.",
      addressLine: "Tehatta, Nadia, West Bengal (Exact landmark editable in CMS)",
      locality: "Tehatta",
      district: "Nadia",
      state: "West Bengal",
      country: "India",
      googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
      hasBarSpace: true,
      barNote:
        "An inviting evening lounge and social dining space at Relax, Tehatta. Offerings and timings can be configured in the CMS.",
    },
    create: {
      id: "primary",
      name: "Relax",
      tagline: "Dining, Cottages, Garden & Family Stays in Tehatta",
      storySummary:
        "Relax brings together slow-cooked culinary traditions, five distinct dining spaces—from climate-controlled AC halls to private cottages and an open lawn—and comfortable family AC accommodation in Tehatta, Nadia, West Bengal.",
      addressLine: "Tehatta, Nadia, West Bengal (Exact landmark editable in CMS)",
      locality: "Tehatta",
      district: "Nadia",
      state: "West Bengal",
      country: "India",
      postalCode: null,
      phonePrimary: null,
      phoneSecondary: null,
      whatsappNumber: null,
      emailPublic: null,
      openingHoursSummary: null,
      openingHoursJson: undefined,
      googleMapsUrl: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
      googleMapsEmbedUrl: null,
      hasBarSpace: true,
      barNote:
        "An inviting evening lounge and social dining space at Relax, Tehatta. Offerings and timings can be configured in the CMS.",
    },
  });

  // 8. Social Links (Only Google Maps — ZERO fabricated Instagram/Facebook handles)
  await prisma.socialLink.upsert({
    where: { id: "seed-social-google-maps" },
    update: {
      platform: "GOOGLE_MAPS",
      label: "Find Relax in Tehatta on Google Maps",
      url: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
      isActive: true,
      displayOrder: 1,
    },
    create: {
      id: "seed-social-google-maps",
      platform: "GOOGLE_MAPS",
      label: "Find Relax in Tehatta on Google Maps",
      url: "https://maps.google.com/?q=Tehatta,Nadia,West+Bengal",
      isActive: true,
      displayOrder: 1,
    },
  });

  // 9. Website Settings (images.slots, homepage.sections, bar_social.content, seo.defaults)
  const websiteSettingSeeds = [
    {
      key: "images.slots",
      category: "media",
      description: "Centralized 11 aspect-ratio-controlled image slots for Relax",
      valueJson: getDefaultImageSlotsSetting(),
      isPublic: true,
    },
    {
      key: "homepage.sections",
      category: "content",
      description: "Editable homepage editorial copy and section headings",
      valueJson: {
        heroTitle: "Unhurried Hospitality in the Heart of Tehatta",
        heroSubtitle:
          "Signature dum biryani, five thoughtful dining settings, an evening social lounge, and calm family AC stays under one roof.",
        biryaniSpotlightTitle: "Slow-Cooked Dum Biryani, Crafted Daily",
        biryaniSpotlightSubtitle:
          "Fragrant aged basmati, balanced spices, and patient dum cooking form the heart of our kitchen.",
        diningSectionTitle: "Five Ways to Dine at Relax",
        diningSectionSubtitle:
          "Choose climate-controlled AC dining halls, airy indoor seating, private rustic cottages, or the open garden lawn.",
        roomsSectionTitle: "Family AC Accommodation",
        roomsSectionSubtitle:
          "Restful air-conditioned rooms in Tehatta with enquiry-based booking confirmed directly by our staff.",
      },
      isPublic: true,
    },
    {
      key: "bar_social.content",
      category: "content",
      description: "Editable copy for the Bar & Social Space page",
      valueJson: {
        headline: "An Inviting Evening Lounge & Social Dining Space",
        description:
          "Designed for unhurried conversation, comfortable seating, and warm evening lighting—our social dining lounge complements the restaurant and garden spaces at Relax.",
        highlights: [
          "Comfortable lounge and table seating",
          "Warm, relaxed evening atmosphere",
          "Full access to our kitchen and tandoor menu",
        ],
        timingsNote: "Evening lounge timings and offerings can be updated by Relax staff in the CMS.",
      },
      isPublic: true,
    },
    {
      key: "seo.defaults",
      category: "seo",
      description: "Default SEO metadata for public pages",
      valueJson: {
        siteName: "Relax — Restaurant, Dining, Bar & Family Stays in Tehatta",
        defaultDescription:
          "Discover Relax in Tehatta, Nadia, West Bengal: signature dum biryani, AC & cottage dining, garden lawn, evening social lounge, and family AC rooms.",
      },
      isPublic: true,
    },
  ];

  for (const setting of websiteSettingSeeds) {
    await prisma.websiteSetting.upsert({
      where: { key: setting.key },
      update: {
        category: setting.category,
        valueJson: setting.valueJson,
        description: setting.description,
        isPublic: setting.isPublic,
        updatedByAdminId: adminUser.id,
      },
      create: {
        key: setting.key,
        category: setting.category,
        valueJson: setting.valueJson,
        description: setting.description,
        isPublic: setting.isPublic,
        updatedByAdminId: adminUser.id,
      },
    });
  }

  // Note: Zero Testimonials and zero Promotions seeded per R5 authenticity rules.
  console.log("[seed] Completed successfully.");
}

main()
  .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
