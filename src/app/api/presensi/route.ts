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
import { createPresensiSchema } from "@/lib/validators/schemas";
import {
  getCurrentTimeWIB,
  getTodayWIB,
  isLateTime,
} from "@/lib/utils";
import type { AttendanceStatus } from "@/types/database";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const sp = request.nextUrl.searchParams;
    const tanggal = sp.get("tanggal")?.trim();
    const bulan = sp.get("bulan")?.trim(); // YYYY-MM
    const status = sp.get("status")?.trim();
    const requestedGuruId = sp.get("guru_id")?.trim();
    const limit = Math.min(Number(sp.get("limit") || 100), 500);

    const isPrivileged =
      auth.session.role === "admin" || auth.session.role === "kepala_sekolah";
    const targetGuruId = isPrivileged
      ? requestedGuruId || undefined
      : auth.session.sub;

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("presensi")
      .select(
        "*, guru:users_guru!presensi_guru_id_fkey(id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran)"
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
    if (status && status !== "all") {
      query = query.eq("status_kehadiran", status);
    }

    const { data, error } = await query;
    if (error) return apiError(error.message, 500);

    return apiOk({ presensi: data || [] });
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
    const parsed = createPresensiSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const tanggal = payload.tanggal || getTodayWIB();
    const waktuMasuk = payload.waktu_masuk || getCurrentTimeWIB();
    const waktuPulang =
      payload.waktu_pulang && payload.waktu_pulang.trim().length > 0
        ? payload.waktu_pulang
        : null;

    const supabase = getSupabaseAdmin();

    // Aturan Bisnis #1: Validasi identitas guru aktif & cegah duplikasi tanggal yang sama
    const { data: userRow, error: userErr } = await supabase
      .from("users_guru")
      .select("id, status_aktif, mata_pelajaran, jabatan")
      .eq("id", auth.session.sub)
      .maybeSingle();

    if (userErr || !userRow || !userRow.status_aktif) {
      return apiError("Akun pegawai tidak valid atau tidak aktif.", 403);
    }

    const { data: existing } = await supabase
      .from("presensi")
      .select("id, status_kehadiran, waktu_masuk")
      .eq("guru_id", auth.session.sub)
      .eq("tanggal", tanggal)
      .maybeSingle();

    if (existing) {
      return apiError(
        "Anda sudah tercatat presensi pada tanggal ini. Gunakan tombol Absen Pulang atau hubungi Admin jika perlu koreksi.",
        409
      );
    }

    const statusKehadiran: AttendanceStatus = isLateTime(waktuMasuk)
      ? "terlambat"
      : "hadir";

    const { data: insertedPresensi, error: insertErr } = await supabase
      .from("presensi")
      .insert({
        guru_id: auth.session.sub,
        tanggal,
        waktu_masuk: waktuMasuk,
        waktu_pulang: waktuPulang,
        status_kehadiran: statusKehadiran,
        keterangan: payload.keterangan || null,
      })
      .select("*")
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        return apiError(
          "Presensi pada tanggal yang sama sudah tercatat.",
          409
        );
      }
      return apiError(insertErr.message, 500);
    }

    // Aturan Bisnis #2: Simpan jurnal mengajar simultan jika diisi
    let insertedJurnal = null;
    if (payload.jurnal) {
      const { data: jData, error: jErr } = await supabase
        .from("jurnal_mengajar")
        .insert({
          presensi_id: insertedPresensi.id,
          guru_id: auth.session.sub,
          tanggal,
          kelas: payload.jurnal.kelas,
          mata_pelajaran: payload.jurnal.mata_pelajaran,
          materi_pembelajaran: payload.jurnal.materi_pembelajaran,
          catatan_kelas: payload.jurnal.catatan_kelas || null,
        })
        .select("*")
        .single();

      if (!jErr) {
        insertedJurnal = jData;
      }
    }

    return apiCreated(
      { presensi: insertedPresensi, jurnal: insertedJurnal },
      statusKehadiran === "terlambat"
        ? "Presensi tersimpan dengan status Terlambat (melewati batas jam masuk)."
        : "Presensi harian berhasil dicatat (Hadir tepat waktu)."
    );
  } catch (err) {
    return handleApiException(err);
  }
}
