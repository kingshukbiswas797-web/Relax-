import { handleRouteError, ok } from "@/lib/api-response";
import { SESSION_COOKIE_NAME, getSessionCookieOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const response = ok({ loggedOut: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
    return response;
  } catch (error) {
    return handleRouteError(error, "POST /api/admin/auth/logout");
  }
}
