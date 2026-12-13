import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/lib/api-response";
import {
  MAX_IMAGE_UPLOAD_BYTES,
  detectImageFormat,
  readLocalUpload,
  uploadImage,
} from "@/lib/storage";

function makeJpegBuffer(totalBytes = 64): Buffer {
  const buf = Buffer.alloc(totalBytes, 0x00);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  return buf;
}

function makePngBuffer(): Buffer {
  const buf = Buffer.alloc(32, 0x00);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  return buf;
}

function makeWebpBuffer(): Buffer {
  const buf = Buffer.alloc(32, 0x00);
  buf.write("RIFF", 0, "ascii");
  buf.write("WEBP", 8, "ascii");
  return buf;
}

function makeAvifBuffer(brand: "avif" | "avis" = "avif"): Buffer {
  const buf = Buffer.alloc(32, 0x00);
  buf.write("ftyp", 4, "ascii");
  buf.write(brand, 8, "ascii");
  return buf;
}

describe("storage — magic-byte image detection", () => {
  it("detects valid JPEG, PNG, WebP, and AVIF magic bytes", () => {
    expect(detectImageFormat(makeJpegBuffer())).toEqual({ ext: "jpg", mime: "image/jpeg" });
    expect(detectImageFormat(makePngBuffer())).toEqual({ ext: "png", mime: "image/png" });
    expect(detectImageFormat(makeWebpBuffer())).toEqual({ ext: "webp", mime: "image/webp" });
    expect(detectImageFormat(makeAvifBuffer("avif"))).toEqual({
      ext: "avif",
      mime: "image/avif",
    });
    expect(detectImageFormat(makeAvifBuffer("avis"))).toEqual({
      ext: "avif",
      mime: "image/avif",
    });
  });

  it("rejects SVG, HTML, JS, and short/unknown buffers", () => {
    expect(detectImageFormat(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(detectImageFormat(Buffer.from("<!DOCTYPE html><script>alert(1)</script>"))).toBeNull();
    expect(detectImageFormat(Buffer.from("console.log('not an image');"))).toBeNull();
    expect(detectImageFormat(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull(); // < 12 bytes
  });
});

describe("storage — upload validation & local disk adapter", () => {
  let tempDir: string;
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "relax-storage-test-"));
    for (const key of [
      "LOCAL_UPLOAD_DIR",
      "CLOUDINARY_CLOUD_NAME",
      "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET",
    ]) {
      savedEnv[key] = process.env[key];
    }
    process.env.LOCAL_UPLOAD_DIR = tempDir;
    process.env.CLOUDINARY_CLOUD_NAME = "";
    process.env.CLOUDINARY_API_KEY = "";
    process.env.CLOUDINARY_API_SECRET = "";
  });

  afterEach(async () => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("writes valid image to local disk and reads it back via readLocalUpload", async () => {
    const png = makePngBuffer();
    const result = await uploadImage({ buffer: png, slotKey: "hero" });

    expect(result.provider).toBe("local");
    expect(result.mimeType).toBe("image/png");
    expect(result.sizeBytes).toBe(png.length);
    expect(result.storageKey).toMatch(/^[a-f0-9-]+\.png$/);
    expect(result.url).toBe(`/api/uploads/${result.storageKey}`);

    const readBack = await readLocalUpload(result.storageKey);
    expect(readBack).not.toBeNull();
    expect(readBack?.mimeType).toBe("image/png");
    expect(readBack?.buffer.equals(png)).toBe(true);
  });

  it("rejects empty files and files exceeding 5MB", async () => {
    await expect(uploadImage({ buffer: Buffer.alloc(0) })).rejects.toMatchObject({
      code: "INVALID_FILE",
      status: 400,
    });

    const overLimit = makeJpegBuffer(MAX_IMAGE_UPLOAD_BYTES + 1);
    await expect(uploadImage({ buffer: overLimit })).rejects.toMatchObject({
      code: "FILE_TOO_LARGE",
      status: 400,
    });

    // Exactly 5MB should succeed
    const atLimit = makeJpegBuffer(MAX_IMAGE_UPLOAD_BYTES);
    const ok = await uploadImage({ buffer: atLimit });
    expect(ok.provider).toBe("local");
    expect(ok.sizeBytes).toBe(MAX_IMAGE_UPLOAD_BYTES);
  });

  it("rejects disguised SVG/HTML/JS payloads and unknown slot keys", async () => {
    const fakePngWithSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    );
    await expect(uploadImage({ buffer: fakePngWithSvg })).rejects.toBeInstanceOf(AppError);
    await expect(uploadImage({ buffer: fakePngWithSvg })).rejects.toMatchObject({
      code: "INVALID_FILE_TYPE",
      status: 400,
    });

    const validJpg = makeJpegBuffer();
    await expect(uploadImage({ buffer: validJpg, slotKey: "nonexistent_slot" })).rejects.toMatchObject(
      {
        code: "INVALID_SLOT_KEY",
        status: 400,
      }
    );
  });

  it("rejects path traversal and invalid upload keys in readLocalUpload", async () => {
    expect(await readLocalUpload("../package.json")).toBeNull();
    expect(await readLocalUpload("..\\package.json")).toBeNull();
    expect(await readLocalUpload("subdir/550e8400-e29b-41d4-a716-446655440000.png")).toBeNull();
    expect(await readLocalUpload("550e8400-e29b-41d4-a716-446655440000.svg")).toBeNull();
    expect(await readLocalUpload("550e8400-e29b-41d4-a716-446655440000.js")).toBeNull();
    expect(await readLocalUpload("not-a-valid-key!.png")).toBeNull();
    expect(await readLocalUpload("550e8400-e29b-41d4-a716-446655440000.png")).toBeNull();
  });
});
