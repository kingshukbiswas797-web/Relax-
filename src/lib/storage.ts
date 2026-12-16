import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import type { StorageProvider } from "@prisma/client";
import { AppError } from "@/lib/api-response";
import {
  getCloudinaryConfig,
  getMaxUploadBytes,
  getUploadStorageDir,
} from "@/lib/env";

export type AllowedImageFormat = {
  ext: "jpg" | "png" | "webp" | "avif";
  mime: "image/jpeg" | "image/png" | "image/webp" | "image/avif";
};

export type StoredImageResult = {
  url: string;
  storageProvider: StorageProvider;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
};

const SAFE_LOCAL_KEY_RE = /^[a-f0-9-]{8,64}\.(jpg|jpeg|png|webp|avif)$/i;

const MIME_TO_ALLOWED_EXT: Record<string, Set<AllowedImageFormat["ext"]>> = {
  "image/jpeg": new Set(["jpg"]),
  "image/jpg": new Set(["jpg"]),
  "image/png": new Set(["png"]),
  "image/webp": new Set(["webp"]),
  "image/avif": new Set(["avif"]),
};

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export function detectImageMagicBytes(buffer: Buffer): AllowedImageFormat | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  // AVIF: ISO BMFF 'ftyp' at offset 4 with brand 'avif' or 'avis'
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const majorBrand = buffer.subarray(8, 12).toString("ascii");
    if (majorBrand === "avif" || majorBrand === "avis") {
      return { ext: "avif", mime: "image/avif" };
    }
    // Check compatible brands up to box size
    const boxSize = Math.min(buffer.readUInt32BE(0), buffer.length, 64);
    for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
      const brand = buffer.subarray(offset, offset + 4).toString("ascii");
      if (brand === "avif" || brand === "avis") {
        return { ext: "avif", mime: "image/avif" };
      }
    }
  }

  return null;
}

export function validateImageUpload(
  buffer: Buffer,
  declaredMime?: string | null,
  originalFilename?: string | null
): AllowedImageFormat {
  const maxBytes = getMaxUploadBytes();
  if (buffer.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Uploaded file is empty.");
  }

  if (buffer.length > maxBytes) {
    throw new AppError(
      413,
      "PAYLOAD_TOO_LARGE",
      `Uploaded file exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }

  const normalizedMime = (declaredMime || "").trim().toLowerCase().split(";")[0];
  if (
    normalizedMime &&
    (normalizedMime.includes("svg") ||
      normalizedMime.includes("html") ||
      normalizedMime.includes("javascript") ||
      normalizedMime.includes("ecmascript") ||
      normalizedMime.includes("pdf") ||
      normalizedMime.includes("executable"))
  ) {
    throw new AppError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Only JPEG, PNG, WebP, and AVIF raster images are supported."
    );
  }

  const detected = detectImageMagicBytes(buffer);
  if (!detected) {
    throw new AppError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Invalid or unsupported image file signature. Only JPEG, PNG, WebP, and AVIF are allowed."
    );
  }

  if (normalizedMime && normalizedMime !== "application/octet-stream") {
    const allowedExts = MIME_TO_ALLOWED_EXT[normalizedMime];
    if (!allowedExts || !allowedExts.has(detected.ext)) {
      throw new AppError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Declared MIME type does not match the image file contents."
      );
    }
  }

  if (originalFilename) {
    const ext = path.extname(originalFilename).toLowerCase();
    if (ext && ![".jpg", ".jpeg", ".png", ".webp", ".avif"].includes(ext)) {
      throw new AppError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Unsupported image file extension. Use .jpg, .jpeg, .png, .webp, or .avif."
      );
    }
  }

  return detected;
}

export function resolveLocalUploadPath(key: string): {
  safeKey: string;
  filePath: string;
  contentType: string;
} {
  if (!SAFE_LOCAL_KEY_RE.test(key)) {
    throw new AppError(400, "INVALID_KEY", "Invalid image asset key.");
  }

  const rootDir = path.resolve(getUploadStorageDir());
  const resolved = path.resolve(rootDir, key);
  const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;

  if (!resolved.startsWith(rootPrefix)) {
    throw new AppError(400, "INVALID_KEY", "Invalid image asset path.");
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = EXT_TO_CONTENT_TYPE[ext];
  if (!contentType) {
    throw new AppError(400, "INVALID_KEY", "Unsupported image key extension.");
  }

  return {
    safeKey: key,
    filePath: resolved,
    contentType,
  };
}

async function uploadToCloudinary(
  buffer: Buffer,
  detected: AllowedImageFormat
): Promise<StoredImageResult> {
  const cfg = getCloudinaryConfig();
  cloudinary.config({
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: cfg.apiSecret,
    secure: true,
  });

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "relax-tehatta",
          resource_type: "image",
          format: detected.ext,
        },
        (error, res) => {
          if (error || !res) {
            reject(error || new Error("Cloudinary upload returned empty response"));
            return;
          }
          resolve({
            secure_url: res.secure_url,
            public_id: res.public_id,
          });
        }
      );
      stream.end(buffer);
    }
  );

  return {
    url: result.secure_url,
    storageProvider: "CLOUDINARY",
    storageKey: result.public_id,
    mimeType: detected.mime,
    sizeBytes: buffer.length,
  };
}

export async function storeImageBuffer(params: {
  buffer: Buffer;
  mimeType?: string | null;
  filename?: string | null;
}): Promise<StoredImageResult> {
  const detected = validateImageUpload(
    params.buffer,
    params.mimeType,
    params.filename
  );

  const cloudinaryCfg = getCloudinaryConfig();
  if (cloudinaryCfg.enabled) {
    return uploadToCloudinary(params.buffer, detected);
  }

  const storageDir = path.resolve(getUploadStorageDir());
  await fs.mkdir(storageDir, { recursive: true });

  const safeFilename = `${crypto.randomUUID()}.${detected.ext}`;
  const { filePath } = resolveLocalUploadPath(safeFilename);
  await fs.writeFile(filePath, params.buffer);

  return {
    url: `/api/uploads/${safeFilename}`,
    storageProvider: "LOCAL",
    storageKey: safeFilename,
    mimeType: detected.mime,
    sizeBytes: params.buffer.length,
  };
}

export async function storeUploadedFile(file: File): Promise<StoredImageResult> {
  const maxBytes = getMaxUploadBytes();
  if (file.size > maxBytes) {
    throw new AppError(
      413,
      "PAYLOAD_TOO_LARGE",
      `Uploaded file exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return storeImageBuffer({
    buffer,
    mimeType: file.type,
    filename: file.name,
  });
}

export async function deleteLocalUploadIfExists(storageKey: string | null | undefined) {
  if (!storageKey || !SAFE_LOCAL_KEY_RE.test(storageKey)) return;
  try {
    const { filePath } = resolveLocalUploadPath(storageKey);
    await fs.unlink(filePath);
  } catch {
    // Ignore missing files during cleanup
  }
}
