import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validators/schemas";
import { verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";
import type { UserRecord } from "@/types/database";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const { identifier, password } = parsed.data;
    const normalized = identifier.trim().toLowerCase();

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from("users_guru")
      .select("*")
      .or(`email.ilike.${normalized},nip_nuptk.eq.${identifier.trim()}`)
      .maybeSingle<UserRecord>();

    if (error) {
      return apiError(`Gagal memeriksa akun: ${error.message}`, 500);
    }

    if (!user || !user.password_hash) {
      return apiError("Email/NIP atau password salah.", 401);
    }

    if (!user.status_aktif) {
      return apiError(
        "Akun Anda berstatus non-aktif. Hubungi Admin Sekolah.",
        403
      );
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return apiError("Email/NIP atau password salah.", 401);
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      nama_lengkap: user.nama_lengkap,
      role: user.role,
      nip_nuptk: user.nip_nuptk,
    });

    await setSessionCookie(token);

    const { password_hash: _removed, ...publicUser } = user;
    void _removed;

    return apiOk(
      { user: publicUser },
      `Selamat datang, ${user.nama_lengkap}.`
    );
  } catch (err) {
    return handleApiException(err);
  }
}
