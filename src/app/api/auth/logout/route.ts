import { apiOk } from "@/lib/api-response";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST() {
  await clearSessionCookie();
  return apiOk({ logged_out: true }, "Anda telah keluar dari sistem.");
}
