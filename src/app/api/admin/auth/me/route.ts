import { NextRequest } from "next/server";
import { apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);
    return apiOk({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
