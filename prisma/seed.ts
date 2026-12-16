import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  AdminRole,
  DietaryType,
  DiningAreaType,
  GalleryCategory,
  PrismaClient,
  SettingCategory,
  SocialPlatform,
  StorageProvider,
} from "@prisma/client";

if (
  !process.env.DATABASE_URL &&
  existsSync(".env") &&
  typeof process.loadEnvFile === "function"
) {
  process.loadEnvFile(".env");
}

const DEFAULT_LOCAL_URL =
  "postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable";

const connectionString = process.env.DATABASE_URL || DEFAULT_LOCAL_URL;
const pool = new Pool({
  connectionString,
  max: Number.parseInt(process.env.PG_POOL_MAX || "2", 10) || 2,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@relaxtehatta.local"
  )
    .trim()
    .toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "RelaxAdmin!2026";
  const staffEmail = (
    process.env.SEED_STAFF_EMAIL || "staff@relaxtehatta.local"
  )
    .trim()
    .toLowerCase();
  const staffPassword = process.env.SEED_STAFF_PASSWORD || "RelaxStaff!2026";

  const [adminPasswordHash, staffPasswordHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(staffPassword, 10),
  ]);

  const adminUser = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {
      name: "Relax Administrator",
      passwordHash: adminPasswordHash,
      role: AdminRole.ADMIN,
      isActive: true,
    },
    create: {
      name: "Relax Administrator",
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: AdminRole.ADMIN,
      isActive: true,
    },
  });

  await prisma.adminUser.upsert({
    where: { email: staffEmail },
    update: {
      name: "Relax Hospitality Staff",
      passwordHash: staffPasswordHash,
      role: AdminRole.STAFF,
      isActive: true,
    },
    create: {
      name: "Relax Hospitality Staff",
      email: staffEmail,
      passwordHash: staffPasswordHash,
      role: AdminRole.STAFF,
      isActive: true,
    },
  });

  // -------------------------------------------------------------------------
  // 7 Menu Categories
  // -------------------------------------------------------------------------
  const categoriesData = [
    {
      name: "Indian",
      slug: "indian",
      description:
        "Comforting regional and North Indian gravies, slow-simmered dals, and seasonal vegetable preparations.",
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Indian cuisine placeholder at Relax, Tehatta",
      slotKey: "category_indian",
      displayOrder: 1,
      isActive: true,
      isFeatured: false,
      seoTitle: "Indian Cuisine | Relax, Tehatta",
      seoDescription:
        "Traditional Indian curries, dals, and breads served fresh at Relax in Tehatta.",
    },
    {
      name: "Tandoor",
      slug: "tandoor",
      description:
        "Char-grilled kebabs, tikkas, and crisp clay-oven flatbreads finished with aromatic spices.",
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Tandoor specialties placeholder at Relax, Tehatta",
      slotKey: "category_tandoor",
      displayOrder: 2,
      isActive: true,
      isFeatured: false,
      seoTitle: "Tandoor Kitchen | Relax, Tehatta",
      seoDescription:
        "Clay-oven tandoori kebabs and freshly baked naan at Relax, Tehatta.",
    },
    {
      name: "Chinese",
      slug: "chinese",
      description:
        "Wok-tossed noodles, fried rice, and Indo-Chinese favourites prepared to order for family dining.",
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Indo-Chinese dishes placeholder at Relax, Tehatta",
      slotKey: "category_chinese",
      displayOrder: 3,
      isActive: true,
      isFeatured: false,
      seoTitle: "Chinese & Wok Dishes | Relax, Tehatta",
      seoDescription:
        "Freshly wok-tossed Indo-Chinese starters, rice, and noodles at Relax.",
    },
    {
      name: "Pizza",
      slug: "pizza",
      description:
        "Crisp oven-baked pizzas topped with house-style sauces, vegetables, and classic savoury combinations.",
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Oven-baked pizza placeholder at Relax, Tehatta",
      slotKey: "category_pizza",
      displayOrder: 4,
      isActive: true,
      isFeatured: false,
      seoTitle: "Pizzas | Relax, Tehatta",
      seoDescription:
        "Hand-stretched pizzas baked fresh for casual dining and family gatherings at Relax.",
    },
    {
      name: "Burgers",
      slug: "burgers",
      description:
        "Toasted brioche-style buns layered with crispy or grilled patties, fresh greens, and house sauces.",
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Gourmet burgers placeholder at Relax, Tehatta",
      slotKey: "category_burgers",
      displayOrder: 5,
      isActive: true,
      isFeatured: false,
      seoTitle: "Burgers | Relax, Tehatta",
      seoDescription:
        "Freshly assembled vegetarian and chicken burgers served at Relax, Tehatta.",
    },
    {
      name: "Biryani",
      slug: "biryani",
      description:
        "Our house pride—fragrant long-grain basmati rice layered with saffron, whole spices, and slow-cooked dum flavours.",
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Signature Biryani placeholder at Relax, Tehatta",
      slotKey: "category_biryani",
      displayOrder: 6,
      isActive: true,
      isFeatured: true,
      seoTitle: "Signature Biryani | Relax, Tehatta",
      seoDescription:
        "Explore Relax's signature dum biryani selection in Tehatta, West Bengal.",
    },
    {
      name: "Special Recommendations",
      slug: "special-recommendations",
      description:
        "Chef-curated favourites and signature Relax plates recommended for first-time visitors and family tables.",
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Chef special recommendations placeholder at Relax, Tehatta",
      slotKey: "signature_biryani",
      displayOrder: 7,
      isActive: true,
      isFeatured: true,
      seoTitle: "Special Recommendations | Relax, Tehatta",
      seoDescription:
        "House-recommended dishes curated by the kitchen team at Relax, Tehatta.",
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.menuCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // -------------------------------------------------------------------------
  // Starter Menu Items (R4 strict: priceInPaise: null, priceDisplayLabel: null)
  // -------------------------------------------------------------------------
  const menuItemsData = [
    {
      categorySlug: "biryani",
      name: "Relax Signature Mutton Dum Biryani",
      slug: "relax-signature-mutton-dum-biryani",
      description:
        "Tender marinated mutton slow-cooked on dum with aged basmati rice, caramelised onions, saffron, and gentle whole spices.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["House Signature", "Slow Dum Cooked"],
      spiceLevel: 2,
      isFeatured: true,
      isRecommended: true,
      displayOrder: 1,
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Relax Signature Mutton Dum Biryani placeholder",
      slotKey: "signature_biryani",
    },
    {
      categorySlug: "biryani",
      name: "Relax Signature Chicken Dum Biryani",
      slug: "relax-signature-chicken-dum-biryani",
      description:
        "Fragrant long-grain basmati rice layered with spiced chicken, fresh mint, and aromatic ghee.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["House Signature", "Guest Favourite"],
      spiceLevel: 2,
      isFeatured: true,
      isRecommended: true,
      displayOrder: 2,
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Relax Signature Chicken Dum Biryani placeholder",
      slotKey: "category_biryani",
    },
    {
      categorySlug: "biryani",
      name: "Subz Zafrani Vegetable Biryani",
      slug: "subz-zafrani-vegetable-biryani",
      description:
        "Seasonal garden vegetables and paneer simmered with saffron-infused basmati rice and roasted cashews.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Vegetarian", "Aromatic"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 3,
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Subz Zafrani Vegetable Biryani placeholder",
      slotKey: "category_biryani",
    },
    {
      categorySlug: "indian",
      name: "Paneer Butter Masala",
      slug: "paneer-butter-masala",
      description:
        "Soft cottage cheese cubes folded into a velvety tomato-cashew gravy finished with butter and kasuri methi.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Family Favourite"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 1,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Paneer Butter Masala placeholder",
      slotKey: "category_indian",
    },
    {
      categorySlug: "indian",
      name: "Slow-Simmered Dal Makhani",
      slug: "slow-simmered-dal-makhani",
      description:
        "Whole black lentils simmered gently with cream, butter, and warm spices for rich North Indian comfort.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Slow Cooked"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 2,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Dal Makhani placeholder",
      slotKey: "category_indian",
    },
    {
      categorySlug: "indian",
      name: "Homestyle Chicken Kosha",
      slug: "homestyle-chicken-kosha",
      description:
        "Classic Bengali slow-braised chicken in a deeply caramelised onion, ginger, and roasted spice masala.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Regional Classic"],
      spiceLevel: 3,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 3,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Homestyle Chicken Kosha placeholder",
      slotKey: "category_indian",
    },
    {
      categorySlug: "tandoor",
      name: "Murgh Malai Kebab",
      slug: "murgh-malai-kebab",
      description:
        "Succulent boneless chicken marinated in cream, cheese, cardamom, and white pepper, roasted in the clay tandoor.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Char-Grilled"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 1,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Murgh Malai Kebab placeholder",
      slotKey: "category_tandoor",
    },
    {
      categorySlug: "tandoor",
      name: "Paneer Tikka Shashlik",
      slug: "paneer-tikka-shashlik",
      description:
        "Skewered cottage cheese, bell peppers, and onions glazed with spiced curd and finished over glowing charcoal.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Tandoor Starter"],
      spiceLevel: 2,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 2,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Paneer Tikka Shashlik placeholder",
      slotKey: "category_tandoor",
    },
    {
      categorySlug: "chinese",
      name: "Wok-Tossed Chilli Chicken",
      slug: "wok-tossed-chilli-chicken",
      description:
        "Crisp chicken morsels tossed in a smoky soy, garlic, and fresh green chilli glaze with spring onions.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Wok Classic"],
      spiceLevel: 3,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 1,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Chilli Chicken placeholder",
      slotKey: "category_chinese",
    },
    {
      categorySlug: "chinese",
      name: "Classic Veg Hakka Noodles",
      slug: "classic-veg-hakka-noodles",
      description:
        "High-flame wok noodles tossed with julienned cabbage, carrots, peppers, and toasted sesame aromatics.",
      dietaryType: DietaryType.VEGAN,
      specialTags: ["Vegan Friendly"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 2,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Veg Hakka Noodles placeholder",
      slotKey: "category_chinese",
    },
    {
      categorySlug: "pizza",
      name: "Garden Farmhouse Pizza",
      slug: "garden-farmhouse-pizza",
      description:
        "Crisp golden crust layered with herb tomato sauce, sweet corn, bell peppers, onions, and mozzarella.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Oven Baked"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 1,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Garden Farmhouse Pizza placeholder",
      slotKey: "category_pizza",
    },
    {
      categorySlug: "pizza",
      name: "Smoked Tandoori Chicken Pizza",
      slug: "smoked-tandoori-chicken-pizza",
      description:
        "Char-grilled tandoori chicken strips, red onions, and fresh coriander baked on a crisp pizza base.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Fusion Favourite"],
      spiceLevel: 2,
      isFeatured: false,
      isRecommended: true,
      displayOrder: 2,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Smoked Tandoori Chicken Pizza placeholder",
      slotKey: "category_pizza",
    },
    {
      categorySlug: "burgers",
      name: "Crispy Herb Veg Burger",
      slug: "crispy-herb-veg-burger",
      description:
        "Golden vegetable and herb patty with crisp lettuce, tomato, and creamy house dressing in a toasted bun.",
      dietaryType: DietaryType.VEG,
      specialTags: ["Quick Bite"],
      spiceLevel: 1,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 1,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Crispy Herb Veg Burger placeholder",
      slotKey: "category_burgers",
    },
    {
      categorySlug: "burgers",
      name: "Char-Grilled Chicken Burger",
      slug: "char-grilled-chicken-burger",
      description:
        "Juicy spiced chicken fillet with pickled slaw, melted cheese, and pepper mayo on a warm bun.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Grilled"],
      spiceLevel: 2,
      isFeatured: false,
      isRecommended: false,
      displayOrder: 2,
      imageUrl: "/placeholders/food_categories.svg",
      imageAlt: "Char-Grilled Chicken Burger placeholder",
      slotKey: "category_burgers",
    },
    {
      categorySlug: "special-recommendations",
      name: "Relax Royal Biryani Platter",
      slug: "relax-royal-biryani-platter",
      description:
        "Chef-recommended signature dum biryani pairing accompanied by burhani-style raita and roasted tandoori accompaniment.",
      dietaryType: DietaryType.NON_VEG,
      specialTags: ["Chef's Pick", "Signature Experience"],
      spiceLevel: 2,
      isFeatured: true,
      isRecommended: true,
      displayOrder: 1,
      imageUrl: "/placeholders/signature_biryani.svg",
      imageAlt: "Relax Royal Biryani Platter placeholder",
      slotKey: "signature_biryani",
    },
  ];

  for (const item of menuItemsData) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const payload = {
      categoryId,
      name: item.name,
      slug: item.slug,
      description: item.description,
      priceInPaise: null,
      currency: "INR",
      priceDisplayLabel: null,
      dietaryType: item.dietaryType,
      specialTags: item.specialTags,
      spiceLevel: item.spiceLevel,
      isFeatured: item.isFeatured,
      isRecommended: item.isRecommended,
      isAvailable: true,
      isOrderable: false,
      prepTimeMinutes: null,
      taxRateBps: null,
      imageUrl: item.imageUrl,
      imageAlt: item.imageAlt,
      slotKey: item.slotKey,
      displayOrder: item.displayOrder,
    };

    await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: payload,
      create: payload,
    });
  }

  // -------------------------------------------------------------------------
  // 6 Dining Areas (R4 strict: capacity, minPartySize, maxPartySize all null)
  // -------------------------------------------------------------------------
  const diningAreasData = [
    {
      name: "AC Dining 1",
      slug: "ac-dining-1",
      areaType: DiningAreaType.AC_DINING,
      shortTagline: "Cool, composed comfort for unhurried family meals",
      description:
        "Our primary air-conditioned dining hall designed with warm earthy finishes, calm acoustic comfort, and attentive table service for families and small celebrations.",
      highlights: [
        "Climate-controlled comfort",
        "Family-friendly table layouts",
        "Full multi-cuisine table service",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: true,
      isReservable: true,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/ac_dining.svg",
      imageAlt: "AC Dining 1 hall placeholder at Relax, Tehatta",
      slotKey: "ac_dining_1",
      displayOrder: 1,
    },
    {
      name: "AC Dining 2",
      slug: "ac-dining-2",
      areaType: DiningAreaType.AC_DINING,
      shortTagline: "Intimate air-conditioned setting for group dinners",
      description:
        "A quiet sister air-conditioned dining space suited to extended family gatherings, weekday lunches, and relaxed evening meals away from the bustle.",
      highlights: [
        "Climate-controlled interior",
        "Suited to family & group dining",
        "Warm rustic lighting",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: true,
      isReservable: true,
      isFeatured: false,
      isActive: true,
      imageUrl: "/placeholders/ac_dining.svg",
      imageAlt: "AC Dining 2 hall placeholder at Relax, Tehatta",
      slotKey: "ac_dining_2",
      displayOrder: 2,
    },
    {
      name: "Indoor Dining 3",
      slug: "indoor-dining-3",
      areaType: DiningAreaType.INDOOR_DINING,
      shortTagline: "Breezy, welcoming indoor hall for everyday dining",
      description:
        "An open, sunlit indoor dining space built for casual lunches, quick tea-time plates, and friendly neighbourhood conversations.",
      highlights: [
        "Open indoor seating",
        "Ideal for casual lunches & quick stops",
        "Easy access to main kitchen",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: false,
      isReservable: true,
      isFeatured: false,
      isActive: true,
      imageUrl: "/placeholders/interiors.svg",
      imageAlt: "Indoor Dining 3 hall placeholder at Relax, Tehatta",
      slotKey: "indoor_dining_3",
      displayOrder: 3,
    },
    {
      name: "Cottage Dining",
      slug: "cottage-dining",
      areaType: DiningAreaType.COTTAGE_DINING,
      shortTagline: "Private rustic cottages tucked amid greenery",
      description:
        "Intimate standalone dining cottages offering rustic charm, added privacy, and a unhurried boutique ambience for special family dinners and milestones.",
      highlights: [
        "Semi-private cottage setting",
        "Rustic timber & warm brick character",
        "Ideal for family celebrations",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: false,
      isReservable: true,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/cottage_dining.svg",
      imageAlt: "Cottage Dining area placeholder at Relax, Tehatta",
      slotKey: "cottage_dining",
      displayOrder: 4,
    },
    {
      name: "Garden & Lawn",
      slug: "garden-lawn",
      areaType: DiningAreaType.GARDEN_LAWN,
      shortTagline: "Open-air lawn dining under Tehatta's evening sky",
      description:
        "Landscaped outdoor garden and lawn seating designed for breezy evenings, weekend family get-togethers, and open-air seasonal gatherings.",
      highlights: [
        "Open-air garden atmosphere",
        "Lush landscaped lawn perimeter",
        "Evening & celebration friendly",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: false,
      isReservable: true,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/garden_lawn.svg",
      imageAlt: "Garden and Lawn dining placeholder at Relax, Tehatta",
      slotKey: "garden_lawn",
      displayOrder: 5,
    },
    {
      name: "Bar & Social Space",
      slug: "bar-social",
      areaType: DiningAreaType.BAR_SOCIAL,
      shortTagline: "A composed lounge & social space for unhurried evenings",
      description:
        "Relax's dedicated lounge and social space offers comfortable seating, warm lighting, and an inviting atmosphere for friends and guests to unwind in Tehatta. Specific lounge offerings and schedules are shared directly by our hospitality team.",
      highlights: [
        "Warm contemporary lounge seating",
        "Social gathering ambience",
        "Paired with Relax kitchen starters",
      ],
      capacity: null,
      minPartySize: null,
      maxPartySize: null,
      isAirConditioned: true,
      isReservable: false,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/bar_social.svg",
      imageAlt: "Bar and Social Space lounge placeholder at Relax, Tehatta",
      slotKey: "bar_social",
      displayOrder: 6,
    },
  ];

  for (const area of diningAreasData) {
    await prisma.diningArea.upsert({
      where: { slug: area.slug },
      update: area,
      create: area,
    });
  }

  // -------------------------------------------------------------------------
  // 2 Rooms (R4 strict: totalUnits, pricePerNightInPaise, occupancy all null)
  // -------------------------------------------------------------------------
  const roomsData = [
    {
      name: "AC Family Room",
      slug: "ac-family-room",
      roomType: "Family AC Accommodation",
      shortDescription:
        "Clean, peaceful air-conditioned accommodation designed for visiting families and travellers in Tehatta.",
      description:
        "Thoughtfully arranged with warm furnishings, reliable air conditioning, and direct access to Relax's dining spaces and landscaped grounds. Room tariffs and unit availability are confirmed directly by our team upon enquiry.",
      amenities: [
        "Air Conditioning",
        "Attached En-Suite Bathroom",
        "In-Room Dining Access",
        "Housekeeping Support",
      ],
      bedConfiguration: "Family bedding (details configurable in CMS)",
      totalUnits: null,
      maxAdults: null,
      maxChildren: null,
      maxOccupancy: null,
      pricePerNightInPaise: null,
      currency: "INR",
      isAirConditioned: true,
      isBookableOnline: false,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/rooms.svg",
      imageAlt: "AC Family Room placeholder at Relax, Tehatta",
      slotKey: "guest_rooms",
      displayOrder: 1,
    },
    {
      name: "AC Deluxe Family Suite",
      slug: "ac-deluxe-family-suite",
      roomType: "Deluxe Family AC Suite",
      shortDescription:
        "Spacious air-conditioned stay option offering extra comfort and quietude for extended family visits.",
      description:
        "Designed for guests seeking additional breathing room and calm hospitality in Tehatta, paired with attentive service from the Relax dining kitchen. Specific suite capacity and seasonal tariffs are shared upon enquiry.",
      amenities: [
        "Air Conditioning",
        "Extended Seating Area",
        "Attached En-Suite Bathroom",
        "Access to Garden & Dining Spaces",
      ],
      bedConfiguration: "Spacious family suite setup (configurable in CMS)",
      totalUnits: null,
      maxAdults: null,
      maxChildren: null,
      maxOccupancy: null,
      pricePerNightInPaise: null,
      currency: "INR",
      isAirConditioned: true,
      isBookableOnline: false,
      isFeatured: true,
      isActive: true,
      imageUrl: "/placeholders/rooms.svg",
      imageAlt: "AC Deluxe Family Suite placeholder at Relax, Tehatta",
      slotKey: "guest_rooms",
      displayOrder: 2,
    },
  ];

  for (const room of roomsData) {
    await prisma.room.upsert({
      where: { slug: room.slug },
      update: room,
      create: room,
    });
  }

  // -------------------------------------------------------------------------
  // 9 Gallery Images (All 9 GalleryCategory values, PLACEHOLDER provider)
  // -------------------------------------------------------------------------
  const galleryData = [
    {
      id: "seed-gallery-exterior",
      title: "Relax Tehatta Exterior Facade",
      caption: "Welcoming entrance and landscaped approach at Relax, Tehatta.",
      altText: "Exterior architectural placeholder for Relax, Tehatta",
      category: GalleryCategory.EXTERIOR,
      slotKey: "gallery_exterior",
      imageUrl: "/placeholders/exterior.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 1,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-interiors",
      title: "Warm Rustic Interiors",
      caption: "Earthy textures, warm timber accents, and calm indoor hospitality.",
      altText: "Interior dining ambience placeholder for Relax, Tehatta",
      category: GalleryCategory.INTERIORS,
      slotKey: "gallery_interiors",
      imageUrl: "/placeholders/interiors.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 2,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-ac-dining",
      title: "AC Dining Halls",
      caption: "Comfortable climate-controlled dining halls for families and guests.",
      altText: "AC dining hall placeholder for Relax, Tehatta",
      category: GalleryCategory.AC_DINING,
      slotKey: "gallery_ac_dining",
      imageUrl: "/placeholders/ac_dining.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 3,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-cottage-dining",
      title: "Cottage Dining Retreats",
      caption: "Private cottage tables designed for intimate family meals.",
      altText: "Cottage dining area placeholder for Relax, Tehatta",
      category: GalleryCategory.COTTAGE_DINING,
      slotKey: "gallery_cottage_dining",
      imageUrl: "/placeholders/cottage_dining.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 4,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-garden-lawn",
      title: "Garden & Open Lawn",
      caption: "Lush open-air lawn and garden seating for pleasant evenings.",
      altText: "Garden and lawn seating placeholder for Relax, Tehatta",
      category: GalleryCategory.GARDEN_LAWN,
      slotKey: "gallery_garden_lawn",
      imageUrl: "/placeholders/garden_lawn.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 5,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-signature-dishes",
      title: "Signature Biryani & Kitchen Craft",
      caption: "Slow-cooked signature biryani and freshly plated multi-cuisine dishes.",
      altText: "Signature dishes placeholder for Relax, Tehatta",
      category: GalleryCategory.SIGNATURE_DISHES,
      slotKey: "gallery_signature_dishes",
      imageUrl: "/placeholders/signature_biryani.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: true,
      isPublished: true,
      displayOrder: 6,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-guest-rooms",
      title: "Family AC Guest Rooms",
      caption: "Peaceful air-conditioned family accommodation in Tehatta.",
      altText: "Family AC guest room placeholder for Relax, Tehatta",
      category: GalleryCategory.GUEST_ROOMS,
      slotKey: "gallery_guest_rooms",
      imageUrl: "/placeholders/rooms.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: false,
      isPublished: true,
      displayOrder: 7,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-bar-social",
      title: "Bar & Social Space",
      caption: "Relaxed lounge seating and social gathering ambience.",
      altText: "Bar and social space placeholder for Relax, Tehatta",
      category: GalleryCategory.BAR_SOCIAL,
      slotKey: "gallery_bar_social",
      imageUrl: "/placeholders/bar_social.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: false,
      isPublished: true,
      displayOrder: 8,
      uploadedById: adminUser.id,
    },
    {
      id: "seed-gallery-events-ambience",
      title: "Evening Gatherings & Ambience",
      caption: "Warm dusk lighting across Relax's dining and lawn spaces.",
      altText: "Events and evening ambience placeholder for Relax, Tehatta",
      category: GalleryCategory.EVENTS_AMBIENCE,
      slotKey: "gallery_events_ambience",
      imageUrl: "/placeholders/gallery.svg",
      storageProvider: StorageProvider.PLACEHOLDER,
      storageKey: null,
      aspectRatio: "4:3",
      isFeatured: false,
      isPublished: true,
      displayOrder: 9,
      uploadedById: adminUser.id,
    },
  ];

  for (const img of galleryData) {
    await prisma.galleryImage.upsert({
      where: { id: img.id },
      update: img,
      create: img,
    });
  }

  // -------------------------------------------------------------------------
  // BusinessInformation (R4 strict: no fabricated phone/email/hours/alcohol)
  // -------------------------------------------------------------------------
  await prisma.businessInformation.upsert({
    where: { singletonKey: "default" },
    update: {
      businessName: "Relax",
      tagline: "Modern Rustic Hospitality in the Heart of Tehatta",
      shortIntro:
        "A welcoming multi-space destination in Tehatta, West Bengal bringing together multi-cuisine family dining, signature biryani, tranquil cottage and garden seating, a calm lounge & social space, and comfortable AC family accommodation.",
      aboutStory:
        "Rooted in Tehatta, Nadia, Relax was conceived as a grounded, unhurried sanctuary where families, travellers, and neighbours can gather over thoughtfully prepared food and rest in clean air-conditioned comfort. From climate-controlled dining halls and private rustic cottages to our open-air garden lawn and lounge social space, every corner is designed for warmth and genuine Bengali hospitality.",
      addressLine: null,
      locality: "Tehatta",
      district: "Nadia",
      state: "West Bengal",
      country: "India",
      postalCode: null,
      primaryPhone: null,
      secondaryPhone: null,
      whatsappNumber: null,
      publicEmail: null,
      googleMapsUrl: null,
      googleMapsEmbedUrl: null,
      latitude: null,
      longitude: null,
      openingHours: [],
      barSocialSummary:
        "Relax's Bar & Social Space is a calm, contemporary lounge setting crafted for evening conversations, relaxed gatherings, and unhurried hospitality in Tehatta.",
      barSocialDisclaimer:
        "Detailed lounge offerings, timings, and seasonal hosting details are updated directly by the Relax hospitality team in the CMS.",
      checkInTime: null,
      checkOutTime: null,
      updatedById: adminUser.id,
    },
    create: {
      singletonKey: "default",
      businessName: "Relax",
      tagline: "Modern Rustic Hospitality in the Heart of Tehatta",
      shortIntro:
        "A welcoming multi-space destination in Tehatta, West Bengal bringing together multi-cuisine family dining, signature biryani, tranquil cottage and garden seating, a calm lounge & social space, and comfortable AC family accommodation.",
      aboutStory:
        "Rooted in Tehatta, Nadia, Relax was conceived as a grounded, unhurried sanctuary where families, travellers, and neighbours can gather over thoughtfully prepared food and rest in clean air-conditioned comfort. From climate-controlled dining halls and private rustic cottages to our open-air garden lawn and lounge social space, every corner is designed for warmth and genuine Bengali hospitality.",
      addressLine: null,
      locality: "Tehatta",
      district: "Nadia",
      state: "West Bengal",
      country: "India",
      postalCode: null,
      primaryPhone: null,
      secondaryPhone: null,
      whatsappNumber: null,
      publicEmail: null,
      googleMapsUrl: null,
      googleMapsEmbedUrl: null,
      latitude: null,
      longitude: null,
      openingHours: [],
      barSocialSummary:
        "Relax's Bar & Social Space is a calm, contemporary lounge setting crafted for evening conversations, relaxed gatherings, and unhurried hospitality in Tehatta.",
      barSocialDisclaimer:
        "Detailed lounge offerings, timings, and seasonal hosting details are updated directly by the Relax hospitality team in the CMS.",
      checkInTime: null,
      checkOutTime: null,
      updatedById: adminUser.id,
    },
  });

  // -------------------------------------------------------------------------
  // SocialLink stubs (url: null, isActive: false per R4)
  // -------------------------------------------------------------------------
  const socialLinksData = [
    {
      id: "seed-social-instagram",
      platform: SocialPlatform.INSTAGRAM,
      label: "Instagram",
      url: null,
      handle: null,
      isActive: false,
      displayOrder: 1,
    },
    {
      id: "seed-social-facebook",
      platform: SocialPlatform.FACEBOOK,
      label: "Facebook",
      url: null,
      handle: null,
      isActive: false,
      displayOrder: 2,
    },
    {
      id: "seed-social-whatsapp",
      platform: SocialPlatform.WHATSAPP,
      label: "WhatsApp",
      url: null,
      handle: null,
      isActive: false,
      displayOrder: 3,
    },
    {
      id: "seed-social-google-maps",
      platform: SocialPlatform.GOOGLE_MAPS,
      label: "Google Maps",
      url: null,
      handle: null,
      isActive: false,
      displayOrder: 4,
    },
  ];

  for (const link of socialLinksData) {
    await prisma.socialLink.upsert({
      where: { id: link.id },
      update: link,
      create: link,
    });
  }

  // -------------------------------------------------------------------------
  // WebsiteSettings (Public CMS + Admin-Only Operational/Ordering Flags)
  // -------------------------------------------------------------------------
  const settingsData = [
    {
      key: "hero_content",
      category: SettingCategory.HERO,
      description: "Homepage hero headline, subheadline, and primary call-to-action labels.",
      isPublic: true,
      adminOnly: false,
      updatedById: adminUser.id,
      value: {
        eyebrow: "Tehatta, Nadia • West Bengal",
        headline: "Warm Rustic Dining, Open Lawns & Peaceful Family Stays",
        subheadline:
          "Welcome to Relax—where signature dum biryani, five distinct dining atmospheres, a calm social lounge, and air-conditioned family rooms come together in Tehatta.",
        primaryCtaLabel: "Explore Menu",
        primaryCtaHref: "/menu",
        secondaryCtaLabel: "Enquire for Tables & Rooms",
        secondaryCtaHref: "/rooms",
      },
    },
    {
      key: "homepage_sections",
      category: SettingCategory.HOMEPAGE,
      description: "Editorial headings and visibility controls for homepage sections.",
      isPublic: true,
      adminOnly: false,
      updatedById: adminUser.id,
      value: {
        biryaniSpotlightTitle: "Signature Dum Biryani",
        biryaniSpotlightSubtitle:
          "Slow-sealed in aromatic saffron and whole spices—crafted daily as the heart of the Relax kitchen.",
        diningSectionTitle: "Five Ways to Gather & Dine",
        diningSectionSubtitle:
          "From cool AC dining halls and private rustic cottages to our open-air garden lawn.",
        roomsSectionTitle: "Family AC Accommodation",
        roomsSectionSubtitle:
          "Clean, restful air-conditioned rooms in Tehatta for visiting families and travellers.",
        showPromotionsStrip: true,
        showReviewsSection: true,
      },
    },
    {
      key: "bar_social_config",
      category: SettingCategory.BAR_SOCIAL,
      description: "CMS copy for the Bar & Social Space section (no fabricated beverage/alcohol claims).",
      isPublic: true,
      adminOnly: false,
      updatedById: adminUser.id,
      value: {
        headline: "Bar & Social Space",
        subheading: "An unhurried lounge atmosphere in Tehatta",
        overview:
          "Designed for relaxed evening conversations and social get-togethers, our lounge area blends warm rustic textures with comfortable seating alongside kitchen starters.",
        highlights: [
          "Comfortable indoor lounge seating",
          "Warm evening lighting and composed ambience",
          "Hospitality details and timings managed directly by our team",
        ],
        note: "Lounge offerings and hosting hours are confirmed directly at the property or updated here by management.",
      },
    },
    {
      key: "image_slots",
      category: SettingCategory.IMAGE_SLOTS,
      description: "Centralized CMS image slot overrides for placeholders and uploaded photography.",
      isPublic: true,
      adminOnly: false,
      updatedById: adminUser.id,
      value: {
        hero: { url: "/placeholders/hero.svg", alt: "Relax hospitality sanctuary in Tehatta" },
        exterior: { url: "/placeholders/exterior.svg", alt: "Relax exterior grounds in Tehatta" },
        interiors: { url: "/placeholders/interiors.svg", alt: "Relax warm interior dining spaces" },
        ac_dining_1: { url: "/placeholders/ac_dining.svg", alt: "AC Dining 1 at Relax" },
        ac_dining_2: { url: "/placeholders/ac_dining.svg", alt: "AC Dining 2 at Relax" },
        indoor_dining_3: { url: "/placeholders/interiors.svg", alt: "Indoor Dining 3 at Relax" },
        cottage_dining: { url: "/placeholders/cottage_dining.svg", alt: "Cottage Dining at Relax" },
        garden_lawn: { url: "/placeholders/garden_lawn.svg", alt: "Garden and Lawn dining at Relax" },
        signature_biryani: { url: "/placeholders/signature_biryani.svg", alt: "Relax Signature Biryani" },
        guest_rooms: { url: "/placeholders/rooms.svg", alt: "Family AC guest rooms at Relax" },
        bar_social: { url: "/placeholders/bar_social.svg", alt: "Bar and Social Space at Relax" },
      },
    },
    {
      key: "seo_global",
      category: SettingCategory.SEO,
      description: "Global SEO defaults (Admin-only editable).",
      isPublic: true,
      adminOnly: true,
      updatedById: adminUser.id,
      value: {
        siteTitle: "Relax | Restaurant, Dining Spaces & Family AC Stays in Tehatta",
        titleTemplate: "%s | Relax, Tehatta",
        defaultDescription:
          "Relax in Tehatta, Nadia, West Bengal offers multi-cuisine dining, signature biryani, AC & cottage dining, garden lawn gatherings, lounge space, and family AC accommodation.",
      },
    },
    {
      key: "ordering_config",
      category: SettingCategory.ORDERING,
      description: "Future online ordering and payment hooks (disabled by default; Admin-only).",
      isPublic: false,
      adminOnly: true,
      updatedById: adminUser.id,
      value: {
        onlineOrderingEnabled: false,
        onlinePaymentsEnabled: false,
        currency: "INR",
      },
    },
    {
      key: "operational_flags",
      category: SettingCategory.OPERATIONS,
      description: "Operational enquiry workflow guardrails (Admin-only).",
      isPublic: false,
      adminOnly: true,
      updatedById: adminUser.id,
      value: {
        enquiriesRequireManualConfirmation: true,
        allowOnlineTableConfirmation: false,
        allowOnlineRoomConfirmation: false,
      },
    },
  ];

  for (const setting of settingsData) {
    await prisma.websiteSettings.upsert({
      where: { key: setting.key },
      update: setting,
      create: setting,
    });
  }

  console.log(
    "Seed completed idempotently: 2 admin/staff users, 7 categories, 15 menu items (null prices), 6 dining areas (null capacities), 2 rooms (null units/tariffs), 9 gallery images, 0 testimonials, 0 promotions."
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
