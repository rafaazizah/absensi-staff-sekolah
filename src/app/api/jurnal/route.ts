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
import { createJurnalSchema } from "@/lib/validators/schemas";
import { getTodayWIB } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const sp = request.nextUrl.searchParams;
    const tanggal = sp.get("tanggal")?.trim();
    const bulan = sp.get("bulan")?.trim();
    const requestedGuruId = sp.get("guru_id")?.trim();
    const limit = Math.min(Number(sp.get("limit") || 100), 500);

    const isPrivileged =
      auth.session.role === "admin" || auth.session.role === "kepala_sekolah";
    const targetGuruId = isPrivileged
      ? requestedGuruId || undefined
      : auth.session.sub;

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("jurnal_mengajar")
      .select(
        "*, guru:users_guru!jurnal_mengajar_guru_id_fkey(id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran)"
      )
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (targetGuruId) {
      query = query.eq("guru_id", targetGuruId);
    }
    if (tanggal) {
      query = query.eq("tanggal", tanggal);
    } else if (bulan && /^\d{4}-\d{2}$/.test(bulan)) {
      const [y, m] = bulan.split("-").map(Number);
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      query = query
        .gte("tanggal", `${bulan}-01`)
        .lte("tanggal", `${bulan}-${String(lastDay).padStart(2, "0")}`);
    }

    const { data, error } = await query;
    if (error) return apiError(error.message, 500);

    return apiOk({ jurnal: data || [] });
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
    const parsed = createJurnalSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const tanggal = payload.tanggal || getTodayWIB();
    const supabase = getSupabaseAdmin();

    // Tautkan otomatis dengan presensi hari tersebut jika belum diberikan
    let presensiId = payload.presensi_id || null;
    if (!presensiId) {
      const { data: todayPresensi } = await supabase
        .from("presensi")
        .select("id")
        .eq("guru_id", auth.session.sub)
        .eq("tanggal", tanggal)
        .maybeSingle();
      if (todayPresensi) presensiId = todayPresensi.id;
    }

    const { data, error } = await supabase
      .from("jurnal_mengajar")
      .insert({
        presensi_id: presensiId,
        guru_id: auth.session.sub,
        tanggal,
        kelas: payload.kelas,
        mata_pelajaran: payload.mata_pelajaran,
        materi_pembelajaran: payload.materi_pembelajaran,
        catatan_kelas: payload.catatan_kelas || null,
      })
      .select("*")
      .single();

    if (error) return apiError(error.message, 500);

    return apiCreated(
      { jurnal: data },
      "Jurnal mengajar / aktivitas berhasil disimpan."
    );
  } catch (err) {
    return handleApiException(err);
  }
}
