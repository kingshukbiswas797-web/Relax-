import { AppError, created, handleRouteError } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { storeUploadedFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await requireAuth(req);

    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Request must be multipart/form-data containing an image file"
      );
    }

    const formData = await req.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File)) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Form field 'file' is required and must be a valid file"
      );
    }

    const stored = await storeUploadedFile(fileEntry);
    return created(stored);
  } catch (error) {
    return handleRouteError(error, "POST /api/admin/upload");
  }
}
