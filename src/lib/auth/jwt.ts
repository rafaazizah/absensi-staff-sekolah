import { SignJWT, jwtVerify } from "jose";
import { SESSION_DURATION_SECONDS } from "@/lib/constants";
import type { SessionPayload, UserRole } from "@/types/database";

function getJwtSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "dev-only-insecure-secret-ganti-di-vercel-env-min-32-chars";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    nama_lengkap: payload.nama_lengkap,
    role: payload.role,
    nip_nuptk: payload.nip_nuptk,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || !payload.role || !payload.email) {
      return null;
    }
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      nama_lengkap: String(payload.nama_lengkap || ""),
      role: payload.role as UserRole,
      nip_nuptk: String(payload.nip_nuptk || ""),
    };
  } catch {
    return null;
  }
}
