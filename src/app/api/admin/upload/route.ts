import { NextRequest } from "next/server";
import { AppError, apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { MAX_IMAGE_UPLOAD_BYTES, uploadImage } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      throw new AppError(
        "INVALID_FORM_DATA",
        "Request must be valid multipart/form-data",
        400
      );
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError("MISSING_FILE", "A valid image file is required", 400);
    }

    if (file.size === 0) {
      throw new AppError("INVALID_FILE", "Uploaded file is empty", 400);
    }

    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      throw new AppError(
        "FILE_TOO_LARGE",
        `Image exceeds maximum allowed size of ${MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024)} MB`,
        400
      );
    }

    const slotKeyRaw = formData.get("slotKey");
    let slotKey: string | null = null;
    if (slotKeyRaw !== null) {
      if (typeof slotKeyRaw !== "string") {
        throw new AppError("INVALID_SLOT_KEY", "slotKey must be a string", 400);
      }
      const trimmed = slotKeyRaw.trim();
      slotKey = trimmed.length > 0 ? trimmed : null;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadImage({ buffer, slotKey });

    logger.info("Admin image uploaded", {
      adminId: admin.id,
      provider: uploaded.provider,
      storageKey: uploaded.storageKey,
      slotKey,
    });

    return apiOk(
      {
        url: uploaded.url,
        storageKey: uploaded.storageKey,
        provider: uploaded.provider,
        width: uploaded.width ?? null,
        height: uploaded.height ?? null,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
      },
      undefined,
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
