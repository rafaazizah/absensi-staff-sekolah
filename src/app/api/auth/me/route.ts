import { apiError, apiOk, handleApiException } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users_guru")
      .select(
        "id, nip_nuptk, nama_lengkap, email, role, jabatan, mata_pelajaran, jadwal_mengajar, status_aktif, created_at, updated_at"
      )
      .eq("id", auth.session.sub)
      .maybeSingle();

    if (error) return apiError(error.message, 500);
    if (!data) return apiError("Akun pengguna tidak ditemukan.", 404);

    return apiOk({ user: data });
  } catch (err) {
    return handleApiException(err);
  }
}
