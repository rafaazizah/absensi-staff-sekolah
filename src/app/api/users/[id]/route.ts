import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { updateUserSchema } from "@/lib/validators/schemas";
import { hashPassword } from "@/lib/auth/password";

const PUBLIC_USER_COLUMNS =
  "id, nip_nuptk, nama_lengkap, email, role, jabatan, mata_pelajaran, jadwal_mengajar, status_aktif, created_at, updated_at";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin", "kepala_sekolah"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users_guru")
      .select(PUBLIC_USER_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) return apiError(error.message, 500);
    if (!data) return apiError("Pengguna tidak ditemukan.", 404);

    return apiOk({ user: data });
  } catch (err) {
    return handleApiException(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (payload.nip_nuptk !== undefined) updateData.nip_nuptk = payload.nip_nuptk;
    if (payload.nama_lengkap !== undefined)
      updateData.nama_lengkap = payload.nama_lengkap;
    if (payload.email !== undefined)
      updateData.email = payload.email.toLowerCase();
    if (payload.role !== undefined) updateData.role = payload.role;
    if (payload.jabatan !== undefined) updateData.jabatan = payload.jabatan;
    if (payload.mata_pelajaran !== undefined)
      updateData.mata_pelajaran = payload.mata_pelajaran;
    if (payload.jadwal_mengajar !== undefined)
      updateData.jadwal_mengajar = payload.jadwal_mengajar;
    if (payload.status_aktif !== undefined)
      updateData.status_aktif = payload.status_aktif;

    if (payload.password && payload.password.trim().length > 0) {
      updateData.password_hash = await hashPassword(payload.password);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users_guru")
      .update(updateData)
      .eq("id", id)
      .select(PUBLIC_USER_COLUMNS)
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return apiError(
          "NIP/NUPTK atau email sudah digunakan pengguna lain.",
          409
        );
      }
      return apiError(error.message, 500);
    }
    if (!data) return apiError("Pengguna tidak ditemukan.", 404);

    return apiOk({ user: data }, "Data pengguna berhasil diperbarui.");
  } catch (err) {
    return handleApiException(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    if (id === auth.session.sub) {
      return apiError("Anda tidak dapat menghapus akun Anda sendiri.", 400);
    }

    const supabase = getSupabaseAdmin();

    // Cek apakah pengguna memiliki riwayat presensi/jurnal/pengajuan
    const { count: presensiCount } = await supabase
      .from("presensi")
      .select("id", { count: "exact", head: true })
      .eq("guru_id", id);

    if (presensiCount && presensiCount > 0) {
      // Soft-deactivate alih-alih menghapus agar integritas audit & laporan tetap terjaga
      const { data, error } = await supabase
        .from("users_guru")
        .update({ status_aktif: false })
        .eq("id", id)
        .select(PUBLIC_USER_COLUMNS)
        .maybeSingle();

      if (error) return apiError(error.message, 500);
      if (!data) return apiError("Pengguna tidak ditemukan.", 404);

      return apiOk(
        { user: data, deactivated: true },
        "Pengguna memiliki riwayat presensi sehingga dinonaktifkan (bukan dihapus permanen)."
      );
    }

    const { error } = await supabase.from("users_guru").delete().eq("id", id);
    if (error) return apiError(error.message, 500);

    return apiOk({ deleted: true }, "Pengguna berhasil dihapus.");
  } catch (err) {
    return handleApiException(err);
  }
}
