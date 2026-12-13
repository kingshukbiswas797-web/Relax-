import { Prisma } from "@prisma/client";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { getOptionalAdminSession, requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { resolveImageSlots } from "@/lib/image-slots";
import { STAFF_EDITABLE_SETTING_KEYS, settingsPatchSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

const STAFF_KEY_SET = new Set<string>(STAFF_EDITABLE_SETTING_KEYS);

function toPrismaJsonValue(value: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (value === null) {
    return Prisma.JsonNull;
  }
  return value as Prisma.InputJsonValue;
}

function toNullablePrismaJsonValue(
  value: unknown
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (value === null) {
    return Prisma.DbNull;
  }
  return value as Prisma.InputJsonValue;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantsInactive = searchParams.get("includeInactive") === "true";

    let includeInactive = false;
    if (wantsInactive) {
      const session = await getOptionalAdminSession(req);
      includeInactive = Boolean(session);
    }

    const [businessInfo, socialLinks, websiteSettings] = await Promise.all([
      prisma.businessInformation.findUnique({
        where: { id: "primary" },
      }),
      prisma.socialLink.findMany({
        where: includeInactive ? {} : { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.websiteSetting.findMany({
        where: includeInactive ? {} : { isPublic: true },
        orderBy: { key: "asc" },
        select: {
          id: true,
          key: true,
          category: true,
          valueJson: true,
          description: true,
          isPublic: true,
          createdAt: true,
          updatedAt: true,
          ...(includeInactive ? { updatedByAdminId: true } : {}),
        },
      }),
    ]);

    const slotsSetting = websiteSettings.find((s) => s.key === "images.slots");
    const imageSlots = resolveImageSlots(slotsSetting?.valueJson);

    return apiOk({
      businessInfo,
      socialLinks,
      websiteSettings,
      imageSlots,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      throw new AppError("INVALID_JSON", "Request body must be valid JSON", 400);
    }

    const parsed = settingsPatchSchema.parse(rawBody);

    if (session.role !== "ADMIN") {
      if (parsed.businessInfo !== undefined) {
        throw new AppError(
          "FORBIDDEN",
          "Only administrators can update business information",
          403
        );
      }

      if (parsed.socialLinks !== undefined) {
        throw new AppError(
          "FORBIDDEN",
          "Only administrators can update social links",
          403
        );
      }

      if (parsed.websiteSettings) {
        for (const item of parsed.websiteSettings) {
          if (!STAFF_KEY_SET.has(item.key)) {
            throw new AppError(
              "FORBIDDEN",
              `Staff members are not permitted to modify setting "${item.key}"`,
              403
            );
          }
        }
      }
    }

    if (parsed.websiteSettings) {
      for (const item of parsed.websiteSettings) {
        if (item.valueJson === undefined) {
          throw new AppError(
            "VALIDATION_ERROR",
            `valueJson is required for setting "${item.key}"`,
            400
          );
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      if (parsed.businessInfo) {
        const bi = parsed.businessInfo;
        const updateData: Prisma.BusinessInformationUpdateInput = {
          ...(bi.name !== undefined ? { name: bi.name } : {}),
          ...(bi.tagline !== undefined ? { tagline: bi.tagline } : {}),
          ...(bi.storySummary !== undefined ? { storySummary: bi.storySummary } : {}),
          ...(bi.addressLine !== undefined ? { addressLine: bi.addressLine } : {}),
          ...(bi.locality !== undefined ? { locality: bi.locality } : {}),
          ...(bi.district !== undefined ? { district: bi.district } : {}),
          ...(bi.state !== undefined ? { state: bi.state } : {}),
          ...(bi.country !== undefined ? { country: bi.country } : {}),
          ...(bi.postalCode !== undefined ? { postalCode: bi.postalCode } : {}),
          ...(bi.phonePrimary !== undefined ? { phonePrimary: bi.phonePrimary } : {}),
          ...(bi.phoneSecondary !== undefined ? { phoneSecondary: bi.phoneSecondary } : {}),
          ...(bi.whatsappNumber !== undefined ? { whatsappNumber: bi.whatsappNumber } : {}),
          ...(bi.emailPublic !== undefined ? { emailPublic: bi.emailPublic } : {}),
          ...(bi.openingHoursSummary !== undefined
            ? { openingHoursSummary: bi.openingHoursSummary }
            : {}),
          ...(bi.openingHoursJson !== undefined
            ? { openingHoursJson: toNullablePrismaJsonValue(bi.openingHoursJson) }
            : {}),
          ...(bi.googleMapsUrl !== undefined ? { googleMapsUrl: bi.googleMapsUrl } : {}),
          ...(bi.googleMapsEmbedUrl !== undefined
            ? { googleMapsEmbedUrl: bi.googleMapsEmbedUrl }
            : {}),
          ...(bi.latitude !== undefined ? { latitude: bi.latitude } : {}),
          ...(bi.longitude !== undefined ? { longitude: bi.longitude } : {}),
          ...(bi.hasBarSpace !== undefined ? { hasBarSpace: bi.hasBarSpace } : {}),
          ...(bi.barNote !== undefined ? { barNote: bi.barNote } : {}),
        };

        await tx.businessInformation.upsert({
          where: { id: "primary" },
          update: updateData,
          create: {
            id: "primary",
            name: bi.name ?? "Relax",
            tagline: bi.tagline ?? "Dining, Cottages, Garden & Family Stays in Tehatta",
            storySummary:
              bi.storySummary ??
              "Hospitality, dining spaces, and family AC stays in Tehatta, Nadia, West Bengal.",
            addressLine: bi.addressLine ?? "Tehatta, Nadia, West Bengal",
            locality: bi.locality ?? "Tehatta",
            district: bi.district ?? "Nadia",
            state: bi.state ?? "West Bengal",
            country: bi.country ?? "India",
            postalCode: bi.postalCode ?? null,
            phonePrimary: bi.phonePrimary ?? null,
            phoneSecondary: bi.phoneSecondary ?? null,
            whatsappNumber: bi.whatsappNumber ?? null,
            emailPublic: bi.emailPublic ?? null,
            openingHoursSummary: bi.openingHoursSummary ?? null,
            openingHoursJson:
              bi.openingHoursJson !== undefined
                ? toNullablePrismaJsonValue(bi.openingHoursJson)
                : Prisma.DbNull,
            googleMapsUrl: bi.googleMapsUrl ?? null,
            googleMapsEmbedUrl: bi.googleMapsEmbedUrl ?? null,
            latitude: bi.latitude ?? null,
            longitude: bi.longitude ?? null,
            hasBarSpace: bi.hasBarSpace ?? true,
            barNote: bi.barNote ?? null,
          },
        });
      }

      if (parsed.socialLinks && parsed.socialLinks.length > 0) {
        for (const link of parsed.socialLinks) {
          if (link._delete && link.id) {
            await tx.socialLink.deleteMany({
              where: { id: link.id },
            });
          } else if (link.id) {
            await tx.socialLink.update({
              where: { id: link.id },
              data: {
                platform: link.platform,
                label: link.label,
                url: link.url,
                isActive: link.isActive,
                displayOrder: link.displayOrder,
              },
            });
          } else if (!link._delete) {
            await tx.socialLink.create({
              data: {
                platform: link.platform,
                label: link.label,
                url: link.url,
                isActive: link.isActive,
                displayOrder: link.displayOrder,
              },
            });
          }
        }
      }

      if (parsed.websiteSettings && parsed.websiteSettings.length > 0) {
        for (const setting of parsed.websiteSettings) {
          await tx.websiteSetting.upsert({
            where: { key: setting.key },
            update: {
              category: setting.category,
              valueJson: toPrismaJsonValue(setting.valueJson),
              ...(setting.description !== undefined
                ? { description: setting.description }
                : {}),
              isPublic: setting.isPublic,
              updatedByAdminId: session.id,
            },
            create: {
              key: setting.key,
              category: setting.category,
              valueJson: toPrismaJsonValue(setting.valueJson),
              description: setting.description ?? null,
              isPublic: setting.isPublic,
              updatedByAdminId: session.id,
            },
          });
        }
      }
    });

    const [businessInfo, socialLinks, websiteSettings] = await Promise.all([
      prisma.businessInformation.findUnique({ where: { id: "primary" } }),
      prisma.socialLink.findMany({
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.websiteSetting.findMany({
        orderBy: { key: "asc" },
      }),
    ]);

    const slotsSetting = websiteSettings.find((s) => s.key === "images.slots");
    const imageSlots = resolveImageSlots(slotsSetting?.valueJson);

    return apiOk({
      businessInfo,
      socialLinks,
      websiteSettings,
      imageSlots,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
