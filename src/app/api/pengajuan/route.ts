import { NextRequest } from "next/server";
import {
  apiCreated,
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createPengajuanSchema } from "@/lib/validators/schemas";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const sp = request.nextUrl.searchParams;
    const status = sp.get("status")?.trim();
    const requestedGuruId = sp.get("guru_id")?.trim();

    const isPrivileged =
      auth.session.role === "admin" || auth.session.role === "kepala_sekolah";
    const targetGuruId = isPrivileged
      ? requestedGuruId || undefined
      : auth.session.sub;

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("pengajuan_izin")
      .select(
        "*, guru:users_guru!pengajuan_izin_guru_id_fkey(id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran), validator:users_guru!pengajuan_izin_validated_by_fkey(id, nama_lengkap)"
      )
      .order("created_at", { ascending: false });

    if (targetGuruId) {
      query = query.eq("guru_id", targetGuruId);
    }
    if (status && status !== "all") {
      query = query.eq("status_validasi", status);
    }

    const { data, error } = await query;
    if (error) return apiError(error.message, 500);

    return apiOk({ pengajuan: data || [] });
  } catch (err) {
    return handleApiException(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["guru", "staff", "admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const body = await request.json().catch(() => null);
    const parsed = createPengajuanSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("pengajuan_izin")
      .insert({
        guru_id: auth.session.sub,
        jenis_pengajuan: payload.jenis_pengajuan,
        tanggal_mulai: payload.tanggal_mulai,
        tanggal_selesai: payload.tanggal_selesai,
        alasan: payload.alasan,
        lampiran_url: payload.lampiran_url || null,
        lampiran_nama: payload.lampiran_nama || null,
        status_validasi: "pending",
      })
      .select("*")
      .single();

    if (error) return apiError(error.message, 500);

    return apiCreated(
      { pengajuan: data },
      "Pengajuan izin/sakit berhasil dikirim dengan status Menunggu verifikasi Admin."
    );
  } catch (err) {
    return handleApiException(err);
  }
}
