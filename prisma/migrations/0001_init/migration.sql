-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "DietaryType" AS ENUM ('VEG', 'NON_VEG', 'VEGAN', 'EGG');

-- CreateEnum
CREATE TYPE "DiningAreaType" AS ENUM ('AC_DINING', 'INDOOR_DINING', 'COTTAGE_DINING', 'GARDEN_LAWN');

-- CreateEnum
CREATE TYPE "AvailabilityStatus" AS ENUM ('AVAILABLE', 'BOOKED', 'BLOCKED', 'ENQUIRY_HOLD');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('PENDING', 'CONTACTED', 'CONFIRMED', 'CANCELLED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "GalleryCategory" AS ENUM ('FOOD', 'BIRYANI', 'RESTAURANT_INTERIORS', 'AC_DINING', 'COTTAGE_SEATING', 'GARDEN', 'LAWN', 'ROOMS', 'EXTERIOR');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PromotionType" AS ENUM ('DINING', 'SEASONAL', 'STAY', 'EVENT', 'GENERAL');

-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('INSTAGRAM', 'FACEBOOK', 'WHATSAPP', 'GOOGLE_MAPS', 'YOUTUBE', 'X', 'WEBSITE');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "passwordHash" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "tokenVersion" INTEGER NOT NULL DEFAULT 1,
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
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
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
    "description" TEXT NOT NULL,
    "price" DECIMAL(10,2),
    "priceNote" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "imageUrl" TEXT,
    "imageSlotKey" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isSpecialRecommendation" BOOLEAN NOT NULL DEFAULT false,
    "dietaryType" "DietaryType" NOT NULL DEFAULT 'VEG',
    "spiceLevel" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "prepTimeMinutes" INTEGER,
    "isOrderableFuture" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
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
    "description" TEXT NOT NULL,
    "capacity" INTEGER,
    "seatingNotes" TEXT,
    "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "imageUrl" TEXT,
    "imageSlotKey" TEXT,
    "isAc" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dining_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "roomNumber" TEXT,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isAc" BOOLEAN NOT NULL DEFAULT true,
    "bedConfiguration" TEXT NOT NULL,
    "maxOccupancy" INTEGER,
    "totalUnits" INTEGER,
    "facilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "imageSlotKey" TEXT,
    "pricePerNight" DECIMAL(10,2),
    "priceNote" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "availabilityNote" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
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
    "unitsAvailable" INTEGER,
    "notes" TEXT,
    "updatedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_enquiries" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "roomId" TEXT,
    "userId" TEXT,
    "guestName" TEXT NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "guestEmail" TEXT,
    "checkInDate" DATE NOT NULL,
    "checkOutDate" DATE NOT NULL,
    "guestsCount" INTEGER NOT NULL,
    "specialRequirements" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledByAdminId" TEXT,
    "sourceChannel" TEXT NOT NULL DEFAULT 'WEB',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "table_reservation_enquiries" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "diningAreaId" TEXT,
    "userId" TEXT,
    "guestName" TEXT NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "guestEmail" TEXT,
    "preferredDate" DATE NOT NULL,
    "preferredTime" TEXT NOT NULL,
    "guestsCount" INTEGER NOT NULL,
    "additionalRequests" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "table_reservation_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gallery_images" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "altText" TEXT NOT NULL,
    "caption" TEXT,
    "category" "GalleryCategory" NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "storageKey" TEXT,
    "imageSlotKey" TEXT,
    "aspectRatio" TEXT NOT NULL DEFAULT '4:3',
    "width" INTEGER,
    "height" INTEGER,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "uploadedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gallery_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "testimonials" (
    "id" TEXT NOT NULL,
    "guestName" TEXT NOT NULL,
    "guestLocation" TEXT,
    "visitContext" TEXT,
    "rating" INTEGER,
    "comment" TEXT NOT NULL,
    "status" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "moderatedByAdminId" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "moderatorNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT NOT NULL,
    "badgeText" TEXT,
    "promotionType" "PromotionType" NOT NULL DEFAULT 'GENERAL',
    "imageUrl" TEXT,
    "ctaLabel" TEXT,
    "ctaHref" TEXT,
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
    "referenceCode" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "contactNumber" TEXT,
    "email" TEXT,
    "subject" TEXT,
    "message" TEXT NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "handledByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_information" (
    "id" TEXT NOT NULL DEFAULT 'primary',
    "name" TEXT NOT NULL DEFAULT 'Relax',
    "tagline" TEXT NOT NULL,
    "storySummary" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL,
    "locality" TEXT NOT NULL DEFAULT 'Tehatta',
    "district" TEXT NOT NULL DEFAULT 'Nadia',
    "state" TEXT NOT NULL DEFAULT 'West Bengal',
    "country" TEXT NOT NULL DEFAULT 'India',
    "postalCode" TEXT,
    "phonePrimary" TEXT,
    "phoneSecondary" TEXT,
    "whatsappNumber" TEXT,
    "emailPublic" TEXT,
    "openingHoursSummary" TEXT,
    "openingHoursJson" JSONB,
    "googleMapsUrl" TEXT,
    "googleMapsEmbedUrl" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "hasBarSpace" BOOLEAN NOT NULL DEFAULT true,
    "barNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_information_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_links" (
    "id" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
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
    "category" TEXT NOT NULL,
    "valueJson" JSONB NOT NULL,
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "updatedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "menu_categories_name_key" ON "menu_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "menu_categories_slug_key" ON "menu_categories"("slug");

-- CreateIndex
CREATE INDEX "menu_categories_isActive_displayOrder_idx" ON "menu_categories"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "menu_items_slug_key" ON "menu_items"("slug");

-- CreateIndex
CREATE INDEX "menu_items_categoryId_isAvailable_displayOrder_idx" ON "menu_items"("categoryId", "isAvailable", "displayOrder");

-- CreateIndex
CREATE INDEX "menu_items_isFeatured_isSpecialRecommendation_idx" ON "menu_items"("isFeatured", "isSpecialRecommendation");

-- CreateIndex
CREATE UNIQUE INDEX "dining_areas_name_key" ON "dining_areas"("name");

-- CreateIndex
CREATE UNIQUE INDEX "dining_areas_slug_key" ON "dining_areas"("slug");

-- CreateIndex
CREATE INDEX "dining_areas_isActive_displayOrder_idx" ON "dining_areas"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_roomNumber_key" ON "rooms"("roomNumber");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_slug_key" ON "rooms"("slug");

-- CreateIndex
CREATE INDEX "rooms_isAvailable_isFeatured_displayOrder_idx" ON "rooms"("isAvailable", "isFeatured", "displayOrder");

-- CreateIndex
CREATE INDEX "room_availability_date_status_idx" ON "room_availability"("date", "status");

-- CreateIndex
CREATE UNIQUE INDEX "room_availability_roomId_date_key" ON "room_availability"("roomId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "booking_enquiries_referenceCode_key" ON "booking_enquiries"("referenceCode");

-- CreateIndex
CREATE INDEX "booking_enquiries_status_createdAt_idx" ON "booking_enquiries"("status", "createdAt");

-- CreateIndex
CREATE INDEX "booking_enquiries_roomId_checkInDate_checkOutDate_idx" ON "booking_enquiries"("roomId", "checkInDate", "checkOutDate");

-- CreateIndex
CREATE INDEX "booking_enquiries_contactNumber_createdAt_idx" ON "booking_enquiries"("contactNumber", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "table_reservation_enquiries_referenceCode_key" ON "table_reservation_enquiries"("referenceCode");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_status_createdAt_idx" ON "table_reservation_enquiries"("status", "createdAt");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_diningAreaId_preferredDate_idx" ON "table_reservation_enquiries"("diningAreaId", "preferredDate");

-- CreateIndex
CREATE INDEX "table_reservation_enquiries_contactNumber_createdAt_idx" ON "table_reservation_enquiries"("contactNumber", "createdAt");

-- CreateIndex
CREATE INDEX "gallery_images_category_isFeatured_isActive_displayOrder_idx" ON "gallery_images"("category", "isFeatured", "isActive", "displayOrder");

-- CreateIndex
CREATE INDEX "testimonials_status_isFeatured_createdAt_idx" ON "testimonials"("status", "isFeatured", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "promotions_slug_key" ON "promotions"("slug");

-- CreateIndex
CREATE INDEX "promotions_isActive_isFeatured_startsAt_endsAt_idx" ON "promotions"("isActive", "isFeatured", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "contact_messages_referenceCode_key" ON "contact_messages"("referenceCode");

-- CreateIndex
CREATE INDEX "contact_messages_status_createdAt_idx" ON "contact_messages"("status", "createdAt");

-- CreateIndex
CREATE INDEX "social_links_isActive_displayOrder_idx" ON "social_links"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "website_settings_key_key" ON "website_settings"("key");

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "menu_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_availability" ADD CONSTRAINT "room_availability_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_availability" ADD CONSTRAINT "room_availability_updatedByAdminId_fkey" FOREIGN KEY ("updatedByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_enquiries" ADD CONSTRAINT "booking_enquiries_handledByAdminId_fkey" FOREIGN KEY ("handledByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_diningAreaId_fkey" FOREIGN KEY ("diningAreaId") REFERENCES "dining_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "table_reservation_enquiries" ADD CONSTRAINT "table_reservation_enquiries_handledByAdminId_fkey" FOREIGN KEY ("handledByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_uploadedByAdminId_fkey" FOREIGN KEY ("uploadedByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_moderatedByAdminId_fkey" FOREIGN KEY ("moderatedByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_handledByAdminId_fkey" FOREIGN KEY ("handledByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_settings" ADD CONSTRAINT "website_settings_updatedByAdminId_fkey" FOREIGN KEY ("updatedByAdminId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
