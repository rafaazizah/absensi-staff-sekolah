import { apiError, apiOk, handleApiException } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getCurrentMonthWIB, getTodayWIB } from "@/lib/utils";
import type {
  AttendanceStatus,
  JurnalRecord,
  PresensiRecord,
  PublicUser,
} from "@/types/database";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const today = getTodayWIB();
    const currentMonth = getCurrentMonthWIB();
    const [y, m] = currentMonth.split("-").map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const monthStart = `${currentMonth}-01`;
    const monthEnd = `${currentMonth}-${String(lastDay).padStart(2, "0")}`;

    const isPersonal =
      auth.session.role === "guru" || auth.session.role === "staff";

    const supabase = getSupabaseAdmin();

    // 1. Pegawai yang dipantau
    let usersQuery = supabase
      .from("users_guru")
      .select("id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran")
      .eq("status_aktif", true)
      .order("nama_lengkap", { ascending: true });

    if (isPersonal) {
      usersQuery = usersQuery.eq("id", auth.session.sub);
    } else {
      usersQuery = usersQuery.in("role", ["guru", "staff"]);
    }

    // 2. Presensi bulan berjalan (mencakup hari ini juga)
    let presensiMonthQuery = supabase
      .from("presensi")
      .select("*")
      .gte("tanggal", monthStart)
      .lte("tanggal", monthEnd);

    if (isPersonal) {
      presensiMonthQuery = presensiMonthQuery.eq("guru_id", auth.session.sub);
    }

    // 3. Jurnal hari ini
    let jurnalTodayQuery = supabase
      .from("jurnal_mengajar")
      .select("*")
      .eq("tanggal", today)
      .order("created_at", { ascending: false });

    if (isPersonal) {
      jurnalTodayQuery = jurnalTodayQuery.eq("guru_id", auth.session.sub);
    }

    // 4. Jumlah pengajuan izin pending
    let pendingLeaveQuery = supabase
      .from("pengajuan_izin")
      .select("id", { count: "exact", head: true })
      .eq("status_validasi", "pending");

    if (isPersonal) {
      pendingLeaveQuery = pendingLeaveQuery.eq("guru_id", auth.session.sub);
    }

    const [usersRes, presensiRes, jurnalRes, pendingRes] = await Promise.all([
      usersQuery,
      presensiMonthQuery,
      jurnalTodayQuery,
      pendingLeaveQuery,
    ]);

    if (usersRes.error) return apiError(usersRes.error.message, 500);
    if (presensiRes.error) return apiError(presensiRes.error.message, 500);
    if (jurnalRes.error) return apiError(jurnalRes.error.message, 500);

    const users = (usersRes.data || []) as Pick<
      PublicUser,
      "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
    >[];
    const presensiMonth = (presensiRes.data || []) as PresensiRecord[];
    const jurnalToday = (jurnalRes.data || []) as JurnalRecord[];

    const todayRows = users.map((u) => {
      const presensi =
        presensiMonth.find((p) => p.guru_id === u.id && p.tanggal === today) ||
        null;
      const jurnals = jurnalToday.filter((j) => j.guru_id === u.id);
      return {
        guru: u,
        presensi,
        jurnal: jurnals,
      };
    });

    const countToday = (s: AttendanceStatus) =>
      todayRows.filter((r) => r.presensi?.status_kehadiran === s).length;

    const kpi = {
      hadir: countToday("hadir"),
      terlambat: countToday("terlambat"),
      izin: countToday("izin"),
      sakit: countToday("sakit"),
      alpha: countToday("alpha"),
      belum_absen: todayRows.filter((r) => !r.presensi).length,
      total_pegawai: users.length,
      pending_izin: pendingRes.count || 0,
      jurnal_hari_ini: jurnalToday.length,
    };

    const monthlyRates = users.map((u) => {
      const recs = presensiMonth.filter((p) => p.guru_id === u.id);
      const hadirCount = recs.filter(
        (r) =>
          r.status_kehadiran === "hadir" || r.status_kehadiran === "terlambat"
      ).length;
      const onTimeCount = recs.filter(
        (r) => r.status_kehadiran === "hadir"
      ).length;
      return {
        guru: u,
        total_hari: recs.length,
        hadir: hadirCount,
        tepat_waktu: onTimeCount,
        persentase_kehadiran: recs.length
          ? Math.round((hadirCount / recs.length) * 100)
          : 0,
        persentase_kedisiplinan: recs.length
          ? Math.round((onTimeCount / recs.length) * 100)
          : 0,
      };
    });

    return apiOk({
      today,
      current_month: currentMonth,
      kpi,
      today_rows: todayRows,
      monthly_rates: monthlyRates,
    });
  } catch (err) {
    return handleApiException(err);
  }
}
