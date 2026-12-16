import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getImageSlot,
  IMAGE_SLOT_LIST,
  IMAGE_SLOTS,
  isValidImageSlotKey,
  resolveSlotMedia,
} from "@/lib/image-slots";
import {
  deleteLocalUploadIfExists,
  detectImageMagicBytes,
  resolveLocalUploadPath,
  storeImageBuffer,
  validateImageUpload,
} from "@/lib/storage";

const JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const WEBP_BYTES = Buffer.concat([
  Buffer.from("RIFF", "ascii"),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP", "ascii"),
  Buffer.from([0x56, 0x50, 0x38, 0x20]),
]);
const AVIF_BYTES = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from("ftypavif", "ascii"),
  Buffer.from([0x00, 0x00, 0x00, 0x00]),
]);

describe("Image magic-byte detection and upload validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("detects JPEG, PNG, WebP, and AVIF magic bytes and rejects non-raster signatures", () => {
    expect(detectImageMagicBytes(JPEG_BYTES)).toEqual({ ext: "jpg", mime: "image/jpeg" });
    expect(detectImageMagicBytes(PNG_BYTES)).toEqual({ ext: "png", mime: "image/png" });
    expect(detectImageMagicBytes(WEBP_BYTES)).toEqual({ ext: "webp", mime: "image/webp" });
    expect(detectImageMagicBytes(AVIF_BYTES)).toEqual({ ext: "avif", mime: "image/avif" });

    expect(detectImageMagicBytes(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(detectImageMagicBytes(Buffer.from("%PDF-1.5\n1 0 obj"))).toBeNull();
    expect(detectImageMagicBytes(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull();
  });

  it("rejects empty files (400), oversized files (413), dangerous MIMEs, and spoofed files (415)", () => {
    expect(() => validateImageUpload(Buffer.alloc(0), "image/png", "a.png")).toThrowError(
      /empty/i
    );

    vi.stubEnv("MAX_UPLOAD_BYTES", "10");
    expect(() => validateImageUpload(PNG_BYTES, "image/png", "big.png")).toThrow();
    try {
      validateImageUpload(PNG_BYTES, "image/png", "big.png");
    } catch (err) {
      expect(err).toMatchObject({ status: 413, code: "PAYLOAD_TOO_LARGE" });
    }
    vi.unstubAllEnvs();

    // SVG / PDF / JS rejected with 415
    for (const mime of [
      "image/svg+xml",
      "text/html",
      "application/javascript",
      "application/pdf",
    ]) {
      expect(() => validateImageUpload(PNG_BYTES, mime, "file.png")).toThrow();
      try {
        validateImageUpload(PNG_BYTES, mime, "file.png");
      } catch (err) {
        expect(err).toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
      }
    }

    // Mismatched declared MIME vs magic bytes
    try {
      validateImageUpload(PNG_BYTES, "image/jpeg", "fake.jpg");
      expect.unreachable("Should have rejected spoofed MIME");
    } catch (err) {
      expect(err).toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
    }

    // Disallowed extension
    try {
      validateImageUpload(PNG_BYTES, "image/png", "payload.svg");
      expect.unreachable("Should have rejected .svg extension");
    } catch (err) {
      expect(err).toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
    }
  });
});

describe("Local upload path traversal protection & filesystem storage", () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "relax-upload-test-"));
    vi.stubEnv("UPLOAD_STORAGE_DIR", tempDir);
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
    vi.stubEnv("CLOUDINARY_API_KEY", "");
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("blocks path traversal and malformed keys while resolving valid UUID keys", () => {
    const validKey = "12345678-1234-4123-8123-1234567890ab.png";
    const resolved = resolveLocalUploadPath(validKey);
    expect(resolved.safeKey).toBe(validKey);
    expect(resolved.contentType).toBe("image/png");
    expect(resolved.filePath.startsWith(path.resolve(tempDir) + path.sep)).toBe(true);

    for (const badKey of [
      "../secret.png",
      "..\\secret.png",
      "12345678-1234-4123-8123-1234567890ab.svg",
      "short.jpg",
      "subdir/12345678-1234-4123-8123-1234567890ab.jpg",
    ]) {
      expect(() => resolveLocalUploadPath(badKey)).toThrow();
      try {
        resolveLocalUploadPath(badKey);
      } catch (err) {
        expect(err).toMatchObject({ status: 400, code: "INVALID_KEY" });
      }
    }
  });

  it("writes validated image buffers to local storage and deletes cleanly", async () => {
    const stored = await storeImageBuffer({
      buffer: PNG_BYTES,
      mimeType: "image/png",
      filename: "dining-hall.png",
    });

    expect(stored.storageProvider).toBe("LOCAL");
    expect(stored.url).toBe(`/api/uploads/${stored.storageKey}`);
    expect(stored.mimeType).toBe("image/png");
    expect(stored.sizeBytes).toBe(PNG_BYTES.length);

    const diskPath = path.join(tempDir, stored.storageKey);
    expect(fs.existsSync(diskPath)).toBe(true);
    expect(fs.readFileSync(diskPath)).toEqual(PNG_BYTES);

    await deleteLocalUploadIfExists(stored.storageKey);
    expect(fs.existsSync(diskPath)).toBe(false);
  });
});

describe("Centralized image slot registry", () => {
  it("defines all canonical slots with placeholder SVGs and safe fallback resolution", () => {
    expect(IMAGE_SLOT_LIST.length).toBeGreaterThanOrEqual(25);
    expect(isValidImageSlotKey("hero")).toBe(true);
    expect(isValidImageSlotKey("signature_biryani")).toBe(true);
    expect(isValidImageSlotKey("gallery_events_ambience")).toBe(true);
    expect(isValidImageSlotKey("unknown_slot")).toBe(false);

    expect(getImageSlot("hero")?.defaultUrl).toBe(IMAGE_SLOTS.hero.defaultUrl);
    expect(getImageSlot("unknown_slot")).toBeNull();

    const defaultHero = resolveSlotMedia("hero");
    expect(defaultHero.url).toBe("/placeholders/hero.svg");
    expect(defaultHero.aspectRatio).toBe("16:9");

    const overridden = resolveSlotMedia(
      "hero",
      { hero: { url: "/api/uploads/hero-photo.jpg", alt: "Relax Hero" } },
      null,
      null
    );
    expect(overridden).toEqual({
      url: "/api/uploads/hero-photo.jpg",
      alt: "Relax Hero",
      aspectRatio: "16:9",
    });

    const explicit = resolveSlotMedia(
      "hero",
      { hero: { url: "/api/uploads/hero-photo.jpg", alt: "Relax Hero" } },
      "/api/uploads/explicit.webp",
      "Explicit Alt"
    );
    expect(explicit.url).toBe("/api/uploads/explicit.webp");
    expect(explicit.alt).toBe("Explicit Alt");
  });
});
