import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS } from "@/lib/constants";
import { verifySessionToken } from "./jwt";
import type { SessionPayload, UserRole } from "@/types/database";

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export interface AuthGuardResult {
  session: SessionPayload | null;
  errorStatus?: 401 | 403;
  errorMessage?: string;
}

export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<AuthGuardResult> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      errorStatus: 401,
      errorMessage: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorStatus: 403,
      errorMessage: "Anda tidak memiliki hak akses untuk fitur ini.",
    };
  }
  return { session };
}
