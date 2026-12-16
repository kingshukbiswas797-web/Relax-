import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { handleRouteError, notFound } from "@/lib/api-response";
import { resolveLocalUploadPath } from "@/lib/storage";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ key: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { key } = await context.params;
    const { filePath, contentType } = resolveLocalUploadPath(key);

    let buffer: Buffer;
    try {
      buffer = await fs.readFile(filePath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT") {
        return notFound("Uploaded image asset was not found");
      }
      throw err;
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/uploads/[key]");
  }
}
