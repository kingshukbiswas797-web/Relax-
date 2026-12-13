import { apiOk } from "@/lib/api-response";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  const res = apiOk({ loggedOut: true });
  clearSessionCookie(res);
  return res;
}
