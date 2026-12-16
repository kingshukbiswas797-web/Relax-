import {
  handleRouteError,
  ok,
  rateLimited,
} from "@/lib/api-response";
import {
  SESSION_COOKIE_NAME,
  authenticateAdminCredentials,
  getSessionCookieOptions,
} from "@/lib/auth";
import { getRateLimitConfig } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const { loginMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("admin_login", clientIp, loginMax, windowMs);
    if (!rl.allowed) {
      return rateLimited(rl.retryAfterSeconds);
    }

    const body = await req.json();
    const parsed = adminLoginSchema.parse(body);

    const { admin, token } = await authenticateAdminCredentials(
      parsed.email,
      parsed.password
    );

    const response = ok({
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    return handleRouteError(error, "POST /api/admin/auth/login");
  }
}
