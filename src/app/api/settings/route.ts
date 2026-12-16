import type { Prisma, SettingCategory } from "@prisma/client";
import { NextRequest } from "next/server";
import { AppError, handleRouteError, ok } from "@/lib/api-response";
import { getOptionalRequestAdmin, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  IMAGE_SLOT_LIST,
  resolveSlotMedia,
  type SlotMediaOverride,
} from "@/lib/image-slots";
import {
  isAdminOnlySettingKey,
  isAllowedWebsiteSettingKey,
  optionalBooleanQuerySchema,
  parseWebsiteSettingValue,
  patchSettingsPayloadSchema,
  type WebsiteSettingKey,
} from "@/lib/validators";

export const dynamic = "force-dynamic";

const SETTING_METADATA: Record<
  WebsiteSettingKey,
  {
    category: SettingCategory;
    isPublic: boolean;
    adminOnly: boolean;
    description: string;
  }
> = {
  hero_content: {
    category: "HERO",
    isPublic: true,
    adminOnly: false,
    description: "Homepage hero headline, subheadline, and primary call-to-action labels.",
  },
  homepage_sections: {
    category: "HOMEPAGE",
    isPublic: true,
    adminOnly: false,
    description: "Editorial headings and visibility controls for homepage sections.",
  },
  bar_social_config: {
    category: "BAR_SOCIAL",
    isPublic: true,
    adminOnly: false,
    description: "CMS copy for the Bar & Social Space section.",
  },
  image_slots: {
    category: "IMAGE_SLOTS",
    isPublic: true,
    adminOnly: false,
    description: "Centralized CMS image slot overrides for placeholders and uploaded photography.",
  },
  seo_global: {
    category: "SEO",
    isPublic: true,
    adminOnly: true,
    description: "Global SEO defaults (Admin-only editable).",
  },
  ordering_config: {
    category: "ORDERING",
    isPublic: false,
    adminOnly: true,
    description: "Future online ordering and payment hooks (Admin-only).",
  },
  operational_flags: {
    category: "OPERATIONS",
    isPublic: false,
    adminOnly: true,
    description: "Operational enquiry workflow guardrails (Admin-only).",
  },
};

async function buildSettingsResponse(isAuthenticated: boolean) {
  const [businessInfoRaw, socialLinks, settingsRows] = await Promise.all([
    prisma.businessInformation.findUnique({
      where: { singletonKey: "default" },
    }),
    prisma.socialLink.findMany({
      where: isAuthenticated ? undefined : { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { label: "asc" }],
    }),
    prisma.websiteSettings.findMany({
      where: isAuthenticated ? undefined : { isPublic: true },
      orderBy: { key: "asc" },
    }),
  ]);

  const businessInfo = businessInfoRaw
    ? isAuthenticated
      ? businessInfoRaw
      : {
          id: businessInfoRaw.id,
          businessName: businessInfoRaw.businessName,
          tagline: businessInfoRaw.tagline,
          shortIntro: businessInfoRaw.shortIntro,
          aboutStory: businessInfoRaw.aboutStory,
          addressLine: businessInfoRaw.addressLine,
          locality: businessInfoRaw.locality,
          district: businessInfoRaw.district,
          state: businessInfoRaw.state,
          country: businessInfoRaw.country,
          postalCode: businessInfoRaw.postalCode,
          primaryPhone: businessInfoRaw.primaryPhone,
          secondaryPhone: businessInfoRaw.secondaryPhone,
          whatsappNumber: businessInfoRaw.whatsappNumber,
          publicEmail: businessInfoRaw.publicEmail,
          googleMapsUrl: businessInfoRaw.googleMapsUrl,
          googleMapsEmbedUrl: businessInfoRaw.googleMapsEmbedUrl,
          latitude: businessInfoRaw.latitude,
          longitude: businessInfoRaw.longitude,
          openingHours: businessInfoRaw.openingHours,
          barSocialSummary: businessInfoRaw.barSocialSummary,
          barSocialDisclaimer: businessInfoRaw.barSocialDisclaimer,
          checkInTime: businessInfoRaw.checkInTime,
          checkOutTime: businessInfoRaw.checkOutTime,
          updatedAt: businessInfoRaw.updatedAt,
        }
    : null;

  const websiteSettings = settingsRows.map((row) =>
    isAuthenticated
      ? row
      : {
          id: row.id,
          key: row.key,
          value: row.value,
          category: row.category,
          description: row.description,
          isPublic: row.isPublic,
          updatedAt: row.updatedAt,
        }
  );

  const settingsByKey = Object.fromEntries(
    settingsRows.map((row) => [row.key, row.value])
  );

  const imageSlotOverrides =
    (settingsByKey.image_slots as Record<string, SlotMediaOverride | undefined> | undefined) ??
    null;

  const imageSlots = IMAGE_SLOT_LIST.map((slot) => {
    const resolved = resolveSlotMedia(slot.key, imageSlotOverrides);
    return {
      key: slot.key,
      label: slot.label,
      section: slot.section,
      aspectRatio: slot.aspectRatio,
      defaultUrl: slot.defaultUrl,
      defaultAlt: slot.defaultAlt,
      url: resolved.url,
      alt: resolved.alt,
    };
  });

  return {
    businessInfo,
    socialLinks,
    websiteSettings,
    settingsByKey,
    imageSlots,
  };
}

export async function GET(req: NextRequest) {
  try {
    const rawIncludePrivate =
      req.nextUrl.searchParams.get("includePrivate") ?? undefined;
    const includePrivate = optionalBooleanQuerySchema.parse(rawIncludePrivate);

    const admin = await getOptionalRequestAdmin(req);
    if (includePrivate && !admin) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required to access private website settings"
      );
    }

    const payload = await buildSettingsResponse(Boolean(admin));
    return ok(payload);
  } catch (error) {
    return handleRouteError(error, "GET /api/settings");
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAuth(req);
    const rawBody: unknown = await req.json();

    if (
      rawBody &&
      typeof rawBody === "object" &&
      !Array.isArray(rawBody) &&
      Array.isArray((rawBody as Record<string, unknown>).websiteSettings)
    ) {
      const entries = (rawBody as { websiteSettings: unknown[] }).websiteSettings;
      for (const entry of entries) {
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
          if (
            Object.prototype.hasOwnProperty.call(entry, "adminOnly") ||
            Object.prototype.hasOwnProperty.call(entry, "isPublic")
          ) {
            throw new AppError(
              403,
              "FORBIDDEN",
              "Setting or mutating adminOnly or isPublic flags is not permitted."
            );
          }
        }
      }
    }

    const parsed = patchSettingsPayloadSchema.parse(rawBody);

    const validatedSettings: Array<{
      key: WebsiteSettingKey;
      value: Prisma.InputJsonValue;
      meta: (typeof SETTING_METADATA)[WebsiteSettingKey];
    }> = [];

    if (parsed.websiteSettings) {
      for (const entry of parsed.websiteSettings) {
        if (!isAllowedWebsiteSettingKey(entry.key)) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            `Unknown website setting key: ${entry.key}`
          );
        }

        const existingSetting = await prisma.websiteSettings.findUnique({
          where: { key: entry.key },
          select: { adminOnly: true },
        });

        const requiresAdmin =
          isAdminOnlySettingKey(entry.key) || Boolean(existingSetting?.adminOnly);

        if (requiresAdmin && admin.role !== "ADMIN") {
          throw new AppError(
            403,
            "FORBIDDEN",
            `Only administrators may modify setting '${entry.key}'.`
          );
        }

        const validatedValue = parseWebsiteSettingValue(entry.key, entry.value);
        validatedSettings.push({
          key: entry.key,
          value: validatedValue as Prisma.InputJsonValue,
          meta: SETTING_METADATA[entry.key],
        });
      }
    }

    await prisma.$transaction(async (tx) => {
      if (parsed.businessInfo) {
        const info = parsed.businessInfo;
        const updateData: Prisma.BusinessInformationUncheckedUpdateInput = {
          updatedById: admin.id,
        };
        if (info.businessName !== undefined) updateData.businessName = info.businessName;
        if (info.tagline !== undefined) updateData.tagline = info.tagline;
        if (info.shortIntro !== undefined) updateData.shortIntro = info.shortIntro;
        if (info.aboutStory !== undefined) updateData.aboutStory = info.aboutStory;
        if (info.addressLine !== undefined) updateData.addressLine = info.addressLine;
        if (info.locality !== undefined) updateData.locality = info.locality;
        if (info.district !== undefined) updateData.district = info.district;
        if (info.state !== undefined) updateData.state = info.state;
        if (info.country !== undefined) updateData.country = info.country;
        if (info.postalCode !== undefined) updateData.postalCode = info.postalCode;
        if (info.primaryPhone !== undefined) updateData.primaryPhone = info.primaryPhone;
        if (info.secondaryPhone !== undefined) updateData.secondaryPhone = info.secondaryPhone;
        if (info.whatsappNumber !== undefined) updateData.whatsappNumber = info.whatsappNumber;
        if (info.publicEmail !== undefined) updateData.publicEmail = info.publicEmail;
        if (info.googleMapsUrl !== undefined) updateData.googleMapsUrl = info.googleMapsUrl;
        if (info.googleMapsEmbedUrl !== undefined) {
          updateData.googleMapsEmbedUrl = info.googleMapsEmbedUrl;
        }
        if (info.latitude !== undefined) updateData.latitude = info.latitude;
        if (info.longitude !== undefined) updateData.longitude = info.longitude;
        if (info.openingHours !== undefined) {
          updateData.openingHours = info.openingHours as Prisma.InputJsonValue;
        }
        if (info.barSocialSummary !== undefined) {
          updateData.barSocialSummary = info.barSocialSummary;
        }
        if (info.barSocialDisclaimer !== undefined) {
          updateData.barSocialDisclaimer = info.barSocialDisclaimer;
        }
        if (info.checkInTime !== undefined) updateData.checkInTime = info.checkInTime;
        if (info.checkOutTime !== undefined) updateData.checkOutTime = info.checkOutTime;

        await tx.businessInformation.upsert({
          where: { singletonKey: "default" },
          update: updateData,
          create: {
            singletonKey: "default",
            businessName: info.businessName ?? "Relax",
            tagline: info.tagline ?? null,
            shortIntro: info.shortIntro ?? null,
            aboutStory: info.aboutStory ?? null,
            addressLine: info.addressLine ?? null,
            locality: info.locality ?? "Tehatta",
            district: info.district ?? "Nadia",
            state: info.state ?? "West Bengal",
            country: info.country ?? "India",
            postalCode: info.postalCode ?? null,
            primaryPhone: info.primaryPhone ?? null,
            secondaryPhone: info.secondaryPhone ?? null,
            whatsappNumber: info.whatsappNumber ?? null,
            publicEmail: info.publicEmail ?? null,
            googleMapsUrl: info.googleMapsUrl ?? null,
            googleMapsEmbedUrl: info.googleMapsEmbedUrl ?? null,
            latitude: info.latitude ?? null,
            longitude: info.longitude ?? null,
            openingHours: (info.openingHours ?? []) as Prisma.InputJsonValue,
            barSocialSummary: info.barSocialSummary ?? null,
            barSocialDisclaimer: info.barSocialDisclaimer ?? null,
            checkInTime: info.checkInTime ?? null,
            checkOutTime: info.checkOutTime ?? null,
            updatedById: admin.id,
          },
        });
      }

      if (parsed.socialLinks) {
        for (const item of parsed.socialLinks) {
          if (item.id) {
            await tx.socialLink.upsert({
              where: { id: item.id },
              update: {
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
              create: {
                id: item.id,
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
            });
          } else {
            await tx.socialLink.create({
              data: {
                platform: item.platform,
                label: item.label,
                url: item.url ?? null,
                handle: item.handle ?? null,
                isActive: item.isActive,
                displayOrder: item.displayOrder,
              },
            });
          }
        }
      }

      for (const setting of validatedSettings) {
        await tx.websiteSettings.upsert({
          where: { key: setting.key },
          update: {
            value: setting.value,
            category: setting.meta.category,
            isPublic: setting.meta.isPublic,
            adminOnly: setting.meta.adminOnly,
            updatedById: admin.id,
          },
          create: {
            key: setting.key,
            value: setting.value,
            category: setting.meta.category,
            description: setting.meta.description,
            isPublic: setting.meta.isPublic,
            adminOnly: setting.meta.adminOnly,
            updatedById: admin.id,
          },
        });
      }
    });

    const updatedPayload = await buildSettingsResponse(true);
    return ok(updatedPayload);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/settings");
  }
}
