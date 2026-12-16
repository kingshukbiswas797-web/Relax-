-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "DietaryType" AS ENUM ('VEG', 'NON_VEG', 'EGG', 'VEGAN');

-- CreateEnum
CREATE TYPE "DiningAreaType" AS ENUM ('AC_DINING', 'INDOOR_DINING', 'COTTAGE_DINING', 'GARDEN_LAWN', 'BAR_SOCIAL');

-- CreateEnum
CREATE TYPE "AvailabilityStatus" AS ENUM ('AVAILABLE', 'LIMITED', 'UNAVAILABLE', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('PENDING', 'CONTACTED', 'RESOLVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "GalleryCategory" AS ENUM ('EXTERIOR', 'INTERIORS', 'AC_DINING', 'COTTAGE_DINING', 'GARDEN_LAWN', 'SIGNATURE_DISHES', 'GUEST_ROOMS', 'BAR_SOCIAL', 'EVENTS_AMBIENCE');

-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('PLACEHOLDER', 'LOCAL', 'CLOUDINARY');

-- CreateEnum
CREATE TYPE "PromotionType" AS ENUM ('DINING', 'ACCOMMODATION', 'SEASONAL', 'EVENT');

-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('INSTAGRAM', 'FACEBOOK', 'YOUTUBE', 'WHATSAPP', 'GOOGLE_MAPS', 'TRIPADVISOR', 'OTHER');

-- CreateEnum
CREATE TYPE "SettingCategory" AS ENUM ('HERO', 'HOMEPAGE', 'BAR_SOCIAL', 'SEO', 'IMAGE_SLOTS', 'ORDERING', 'OPERATIONS');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "preferredLocale" TEXT NOT NULL DEFAULT 'en-IN',
    "marketingOptIn" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "imageAlt" TEXT,
    "slotKey" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_items" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "priceInPaise" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "priceDisplayLabel" TEXT,
    "dietaryType" "DietaryType" NOT NULL DEFAULT 'VEG',
    "specialTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "spiceLevel" INTEGER,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "isOrderable" BOOLEAN NOT NULL DEFAULT false,
    "prepTimeMinutes" INTEGER,
    "taxRateBps" INTEGER,
    "imageUrl" TEXT,
    "imageAlt" TEXT,
    "slotKey" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dining_areas" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "areaType" "DiningAreaType" NOT NULL,
    "shortTagline" TEXT,
    "description" TEXT,
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "capacity" INTEGER,
    "minPartySize" INTEGER,
    "maxPartySize" INTEGER,
    "isAirConditioned" BOOLEAN NOT NULL DEFAULT false,
    "isReservable" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "imageUrl" TEXT,
    "imageAlt" TEXT,
    "slotKey" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dining_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "roomType" TEXT NOT NULL,
    "shortDescription" TEXT,
    "description" TEXT,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "bedConfiguration" TEXT,
    "totalUnits" INTEGER,
    "maxAdults" INTEGER,
    "maxChildren" INTEGER,
    "maxOccupancy" INTEGER,
    "pricePerNightInPaise" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isAirConditioned" BOOLEAN NOT NULL DEFAULT true,
    "isBookableOnline" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "imageUrl" TEXT,
    "imageAlt" TEXT,
    "slotKey" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_availability" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "AvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
    "availableUnits" INTEGER,
    "overridePriceInPaise" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_enquiries" (
    "id" TEXT NOT NULL,
    "enquiryReference" TEXT NOT NULL,
    "roomId" TEXT,
    "userId" TEXT,
    "guestName" TEXT NOT NULL,
    "guestEmail" TEXT,
    "guestPhone" TEXT NOT NULL,
    "checkInDate" DATE NOT NULL,
    "checkOutDate" DATE NOT NULL,
    "adultsCount" INTEGER NOT NULL,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "roomsRequested" INTEGER NOT NULL DEFAULT 1,
    "specialRequests" TEXT,
    "estimatedTotalInPaise" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "paymentIntentRef" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledById" TEXT,
    "dedupeHash" TEXT NOT NULL,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "table_reservation_enquiries" (
    "id" TEXT NOT NULL,
    "enquiryReference" TEXT NOT NULL,
    "diningAreaId" TEXT,
    "userId" TEXT,
    "guestName" TEXT NOT NULL,
    "guestEmail" TEXT,
    "guestPhone" TEXT NOT NULL,
    "reservationDate" DATE NOT NULL,
    "preferredTimeSlot" TEXT NOT NULL,
    "partySize" INTEGER NOT NULL,
    "occasion" TEXT,
    "specialRequests" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledById" TEXT,
    "dedupeHash" TEXT NOT NULL,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "table_reservation_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gallery_images" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "caption" TEXT,
    "altText" TEXT NOT NULL,
    "category" "GalleryCategory" NOT NULL,
    "slotKey" TEXT,
    "imageUrl" TEXT NOT NULL,
    "storageProvider" "StorageProvider" NOT NULL DEFAULT 'PLACEHOLDER',
    "storageKey" TEXT,
    "aspectRatio" TEXT NOT NULL DEFAULT '4:3',
    "width" INTEGER,
    "height" INTEGER,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gallery_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "testimonials" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "guestName" TEXT NOT NULL,
    "guestLocation" TEXT,
    "visitContext" TEXT,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "comment" TEXT NOT NULL,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "moderationNotes" TEXT,
    "moderatedById" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "badgeText" TEXT,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "promoType" "PromotionType" NOT NULL DEFAULT 'DINING',
    "promoCode" TEXT,
    "discountLabel" TEXT,
    "imageUrl" TEXT,
    "imageAlt" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_messages" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "senderName" TEXT NOT NULL,
    "senderEmail" TEXT,
    "senderPhone" TEXT,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "enquiryTopic" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledById" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_information" (
    "id" TEXT NOT NULL,
    "singletonKey" TEXT NOT NULL DEFAULT 'default',
    "businessName" TEXT NOT NULL DEFAULT 'Relax',
    "tagline" TEXT,
    "shortIntro" TEXT,
    "aboutStory" TEXT,
    "addressLine" TEXT,
    "locality" TEXT NOT NULL DEFAULT 'Tehatta',
    "district" TEXT NOT NULL DEFAULT 'Nadia',
    "state" TEXT NOT NULL DEFAULT 'West Bengal',
    "country" TEXT NOT NULL DEFAULT 'India',
    "postalCode" TEXT,
    "primaryPhone" TEXT,
    "secondaryPhone" TEXT,
    "whatsappNumber" TEXT,
    "publicEmail" TEXT,
    "googleMapsUrl" TEXT,
    "googleMapsEmbedUrl" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "openingHours" JSONB NOT NULL DEFAULT '[]',
    "barSocialSummary" TEXT,
    "barSocialDisclaimer" TEXT,
    "checkInTime" TEXT,
    "checkOutTime" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_information_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_links" (
    "id" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "handle" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "category" "SettingCategory" NOT NULL DEFAULT 'HOMEPAGE',
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "adminOnly" BOOLEAN NOT NULL DEFAULT false,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_userId_key" ON "admin_users"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_users_role_isActive_idx" ON "admin_users"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "menu_categories_slug_key" ON "menu_categories"("slug");

-- CreateIndex
CREATE INDEX "menu_categories_isActive_displayOrder_idx" ON "menu_categories"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "menu_items_slug_key" ON "menu_items"("slug");

-- CreateIndex
CREATE INDEX "menu_items_categoryId_isAvailable_displayOrder_idx" ON "menu_items"("categoryId", "isAvailable", "displayOrder");

-- CreateIndex
CREATE INDEX "menu_items_dietaryType_idx" ON "menu_items"("dietaryType");

-- CreateIndex
CREATE INDEX "menu_items_isFeatured_isRecommended_idx" ON "menu_items"("isFeatured", "isRecommended");

-- CreateIndex
CREATE UNIQUE INDEX "dining_areas_slug_key" ON "dining_areas"("slug");

-- CreateIndex
CREATE INDEX "dining_areas_areaType_isActive_displayOrder_idx" ON "dining_areas"("areaType", "isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_slug_key" ON "rooms"("slug");

-- CreateIndex
CREATE INDEX "rooms_isActive_isFeatured_displayOrder_idx" ON "rooms"("isActive", "isFeatured", "displayOrder");

-- CreateIndex
CREATE INDEX "room_availability_roomId_date_status_idx" ON "room_availability"("roomId", "date", "status");

-- CreateIndex
CREATE UNIQUE INDEX "room_availability_roomId_date_key" ON "room_availability"("roomId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "booking_enquiries_enquiryReference_key" ON "booking_enquiries"("enquiryReference");

-- CreateIndex
CREATE INDEX "booking_enquiries_status_createdAt_idx" ON "booking_enquiries"("status", "createdAt");

-- CreateIndex
CREATE INDEX "booking_enquiries_roomId_checkInDate_checkOutDate_idx" ON "booking_enquiries"("roomId", "checkInDate", "checkOutDate");

-- CreateIndex
CREATE INDEX "booking_enquiries_dedupeHash_createdAt_idx" ON "booking_enquiries"("dedupeHash", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "table_reservation_enquiries_enquiryReference_key" ON "table_reservation_enquiries"("enquiryReference");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_status_reservationDate_idx" ON "table_reservation_enquiries"("status", "reservationDate");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_diningAreaId_reservationDate_idx" ON "table_reservation_enquiries"("diningAreaId", "reservationDate");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_dedupeHash_createdAt_idx" ON "table_reservation_enquiries"("dedupeHash", "createdAt");

-- CreateIndex
CREATE INDEX "gallery_images_category_isPublished_displayOrder_idx" ON "gallery_images"("category", "isPublished", "displayOrder");

-- CreateIndex
CREATE INDEX "gallery_images_isFeatured_isPublished_idx" ON "gallery_images"("isFeatured", "isPublished");

-- CreateIndex
CREATE INDEX "gallery_images_slotKey_idx" ON "gallery_images"("slotKey");

-- CreateIndex
CREATE INDEX "testimonials_status_isFeatured_createdAt_idx" ON "testimonials"("status", "isFeatured", "createdAt");

-- CreateIndex
CREATE INDEX "testimonials_rating_idx" ON "testimonials"("rating");

-- CreateIndex
CREATE UNIQUE INDEX "promotions_slug_key" ON "promotions"("slug");

-- CreateIndex
CREATE INDEX "promotions_isActive_isFeatured_displayOrder_idx" ON "promotions"("isActive", "isFeatured", "displayOrder");

-- CreateIndex
CREATE INDEX "promotions_startsAt_endsAt_idx" ON "promotions"("startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "contact_messages_status_createdAt_idx" ON "contact_messages"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "business_information_singletonKey_key" ON "business_information"("singletonKey");

-- CreateIndex
CREATE INDEX "social_links_isActive_displayOrder_idx" ON "social_links"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "website_settings_key_key" ON "website_settings"("key");

-- CreateIndex
CREATE INDEX "website_settings_category_isPublic_idx" ON "website_settings"("category", "isPublic");

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "menu_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_availability" ADD CONSTRAINT "room_availability_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_diningAreaId_fkey" FOREIGN KEY ("diningAreaId") REFERENCES "dining_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_moderatedById_fkey" FOREIGN KEY ("moderatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_information" ADD CONSTRAINT "business_information_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_settings" ADD CONSTRAINT "website_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
