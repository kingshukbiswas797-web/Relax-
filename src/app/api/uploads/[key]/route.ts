import { NextResponse } from "next/server";
import { apiError, handleApiError } from "@/lib/api-response";
import { readLocalUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

const SAFE_UPLOAD_KEY_REGEX = /^[a-f0-9-]+\.(jpg|jpeg|png|webp|avif)$/i;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;

    if (!key || !SAFE_UPLOAD_KEY_REGEX.test(key) || key.includes("..")) {
      return apiError("INVALID_UPLOAD_KEY", "Invalid upload key", 400);
    }

    const file = await readLocalUpload(key);
    if (!file) {
      return apiError("NOT_FOUND", "Uploaded image not found", 404);
    }

    return new NextResponse(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.buffer.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
