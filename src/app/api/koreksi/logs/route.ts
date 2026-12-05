import { NextRequest } from "next/server";
import { apiError, apiOk, handleApiException } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "kepala_sekolah"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const limit = Math.min(
      Number(request.nextUrl.searchParams.get("limit") || 100),
      500
    );

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("log_koreksi")
      .select(
        `
        *,
        admin:users_guru!log_koreksi_admin_id_fkey(id, nama_lengkap, email),
        presensi:presensi!log_koreksi_presensi_id_fkey(
          id,
          tanggal,
          guru_id,
          guru:users_guru!presensi_guru_id_fkey(id, nama_lengkap, nip_nuptk, role)
        )
      `
      )
      .order("waktu_koreksi", { ascending: false })
      .limit(limit);

    if (error) return apiError(error.message, 500);

    return apiOk({ logs: data || [] });
  } catch (err) {
    return handleApiException(err);
  }
}
