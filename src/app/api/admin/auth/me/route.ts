import { handleRouteError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const admin = await requireAuth(req);
    return ok({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/admin/auth/me");
  }
}
