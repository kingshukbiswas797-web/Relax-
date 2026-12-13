import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "./api-response";
import { getEnv, isCloudinaryConfigured } from "./env";
import { isValidImageSlotKey } from "./image-slots";

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface DetectedImageFormat {
  ext: "jpg" | "png" | "webp" | "avif";
  mime: "image/jpeg" | "image/png" | "image/webp" | "image/avif";
}

export interface UploadedImageResult {
  url: string;
  storageKey: string;
  provider: "cloudinary" | "local";
  width?: number;
  height?: number;
  mimeType: string;
  sizeBytes: number;
}

export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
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

  // AVIF: ....ftypavif / ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") {
      return { ext: "avif", mime: "image/avif" };
    }
  }

  return null;
}

export async function uploadImage(input: {
  buffer: Buffer;
  slotKey?: string | null;
}): Promise<UploadedImageResult> {
  const { buffer, slotKey } = input;

  if (!buffer || buffer.length === 0) {
    throw new AppError("INVALID_FILE", "Uploaded file is empty", 400);
  }

  if (buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw new AppError(
      "FILE_TOO_LARGE",
      `Image exceeds maximum allowed size of ${MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024)} MB`,
      400
    );
  }

  const format = detectImageFormat(buffer);
  if (!format) {
    throw new AppError(
      "INVALID_FILE_TYPE",
      "Unsupported or invalid image file. Only JPEG, PNG, WebP, and AVIF images are allowed.",
      400
    );
  }

  if (slotKey && !isValidImageSlotKey(slotKey)) {
    throw new AppError("INVALID_SLOT_KEY", "Unknown image slot key", 400);
  }

  const env = getEnv();

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    const folder = slotKey ? `${env.CLOUDINARY_FOLDER}/${slotKey}` : env.CLOUDINARY_FOLDER;
    const publicId = randomUUID();

    const uploaded = await new Promise<{
      secure_url: string;
      public_id: string;
      width?: number;
      height?: number;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: publicId,
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }
          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
            width: result.width,
            height: result.height,
          });
        }
      );
      stream.end(buffer);
    });

    return {
      url: uploaded.secure_url,
      storageKey: uploaded.public_id,
      provider: "cloudinary",
      width: uploaded.width,
      height: uploaded.height,
      mimeType: format.mime,
      sizeBytes: buffer.length,
    };
  }

  const uploadDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.LOCAL_UPLOAD_DIR);
  await fs.mkdir(uploadDir, { recursive: true });

  const storageKey = `${randomUUID()}.${format.ext}`;
  const targetPath = path.resolve(/*turbopackIgnore: true*/ uploadDir, storageKey);

  if (!targetPath.startsWith(uploadDir + path.sep)) {
    throw new AppError("INVALID_PATH", "Invalid upload destination", 400);
  }

  await fs.writeFile(targetPath, buffer);

  return {
    url: `/api/uploads/${storageKey}`,
    storageKey,
    provider: "local",
    mimeType: format.mime,
    sizeBytes: buffer.length,
  };
}

const SAFE_UPLOAD_KEY_REGEX = /^[a-f0-9-]+\.(jpg|jpeg|png|webp|avif)$/i;

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export async function readLocalUpload(
  key: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  if (!SAFE_UPLOAD_KEY_REGEX.test(key)) {
    return null;
  }

  const env = getEnv();
  const uploadDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.LOCAL_UPLOAD_DIR);
  const resolved = path.resolve(/*turbopackIgnore: true*/ uploadDir, key);

  if (!resolved.startsWith(uploadDir + path.sep)) {
    return null;
  }

  try {
    const buffer = await fs.readFile(resolved);
    const ext = key.split(".").pop()?.toLowerCase() ?? "jpg";
    return {
      buffer,
      mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream",
    };
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}
