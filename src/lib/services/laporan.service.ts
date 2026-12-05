import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getReportDateRange } from "@/lib/utils";
import type {
  AttendanceStatus,
  JurnalRecord,
  PresensiRecord,
  PublicUser,
  UserRole,
} from "@/types/database";

export interface StaffReportRow {
  guru: Pick<
    PublicUser,
    "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
  >;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpha: number;
  total_hari: number;
  total_jurnal: number;
  persentase_kehadiran: number;
  persentase_kedisiplinan: number;
}

export interface LaporanResult {
  periode: "harian" | "bulanan" | "semester";
  label_periode: string;
  start_date: string;
  end_date: string;
  ringkasan: {
    total_pegawai: number;
    total_hadir: number;
    total_terlambat: number;
    total_izin: number;
    total_sakit: number;
    total_alpha: number;
    total_jurnal: number;
    total_pengajuan_pending: number;
    total_koreksi: number;
    rata_kehadiran: number;
    rata_kedisiplinan: number;
  };
  rekap_pegawai: StaffReportRow[];
  detail_presensi: PresensiRecord[];
  detail_jurnal: JurnalRecord[];
}

export async function generateLaporanData(params: {
  periode: "harian" | "bulanan" | "semester";
  tanggal?: string;
  bulan?: string;
  semester?: string;
  guruId?: string;
  roleFilter?: UserRole | "all";
}): Promise<LaporanResult> {
  const supabase = getSupabaseAdmin();
  const { startDate, endDate, label } = getReportDateRange(
    params.periode,
    params.tanggal,
    params.bulan,
    params.semester
  );

  // 1. D1: Ambil pegawai aktif (guru & staff secara default)
  let usersQuery = supabase
    .from("users_guru")
    .select("id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran")
    .eq("status_aktif", true)
    .order("nama_lengkap", { ascending: true });

  if (params.guruId) {
    usersQuery = usersQuery.eq("id", params.guruId);
  } else if (params.roleFilter && params.roleFilter !== "all") {
    usersQuery = usersQuery.eq("role", params.roleFilter);
  } else {
    usersQuery = usersQuery.in("role", ["guru", "staff"]);
  }

  // 2. D2: Ambil presensi dalam rentang tanggal
  let presensiQuery = supabase
    .from("presensi")
    .select(
      "*, guru:users_guru!presensi_guru_id_fkey(id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran)"
    )
    .gte("tanggal", startDate)
    .lte("tanggal", endDate)
    .order("tanggal", { ascending: false });

  if (params.guruId) {
    presensiQuery = presensiQuery.eq("guru_id", params.guruId);
  }

  // 3. D3: Ambil jurnal mengajar dalam rentang tanggal
  let jurnalQuery = supabase
    .from("jurnal_mengajar")
    .select(
      "*, guru:users_guru!jurnal_mengajar_guru_id_fkey(id, nip_nuptk, nama_lengkap, role, jabatan, mata_pelajaran)"
    )
    .gte("tanggal", startDate)
    .lte("tanggal", endDate)
    .order("tanggal", { ascending: false });

  if (params.guruId) {
    jurnalQuery = jurnalQuery.eq("guru_id", params.guruId);
  }

  // 4. D4: Hitung pengajuan pending dalam rentang
  const pengajuanQuery = supabase
    .from("pengajuan_izin")
    .select("id", { count: "exact", head: true })
    .eq("status_validasi", "pending");

  // 5. D5: Hitung log koreksi dalam rentang waktu
  const logQuery = supabase
    .from("log_koreksi")
    .select("id", { count: "exact", head: true })
    .gte("waktu_koreksi", `${startDate}T00:00:00+07:00`)
    .lte("waktu_koreksi", `${endDate}T23:59:59+07:00`);

  const [usersRes, presensiRes, jurnalRes, pengajuanRes, logRes] =
    await Promise.all([
      usersQuery,
      presensiQuery,
      jurnalQuery,
      pengajuanQuery,
      logQuery,
    ]);

  if (usersRes.error) throw new Error(usersRes.error.message);
  if (presensiRes.error) throw new Error(presensiRes.error.message);
  if (jurnalRes.error) throw new Error(jurnalRes.error.message);

  const users = (usersRes.data || []) as StaffReportRow["guru"][];
  const userIds = new Set(users.map((u) => u.id));
  const presensiList = ((presensiRes.data || []) as PresensiRecord[]).filter(
    (p) => userIds.has(p.guru_id)
  );
  const jurnalList = ((jurnalRes.data || []) as JurnalRecord[]).filter((j) =>
    userIds.has(j.guru_id)
  );

  // Agregasi per pegawai
  const rekapPegawai: StaffReportRow[] = users.map((u) => {
    const records = presensiList.filter((p) => p.guru_id === u.id);
    const jurnals = jurnalList.filter((j) => j.guru_id === u.id);
    const countStatus = (s: AttendanceStatus) =>
      records.filter((r) => r.status_kehadiran === s).length;

    const hadir = countStatus("hadir");
    const terlambat = countStatus("terlambat");
    const izin = countStatus("izin");
    const sakit = countStatus("sakit");
    const alpha = countStatus("alpha");
    const total_hari = records.length;

    const persentase_kehadiran = total_hari
      ? Math.round(((hadir + terlambat) / total_hari) * 100)
      : 0;
    const persentase_kedisiplinan = total_hari
      ? Math.round((hadir / total_hari) * 100)
      : 0;

    return {
      guru: u,
      hadir,
      terlambat,
      izin,
      sakit,
      alpha,
      total_hari,
      total_jurnal: jurnals.length,
      persentase_kehadiran,
      persentase_kedisiplinan,
    };
  });

  const totalHadir = rekapPegawai.reduce((acc, r) => acc + r.hadir, 0);
  const totalTerlambat = rekapPegawai.reduce((acc, r) => acc + r.terlambat, 0);
  const totalIzin = rekapPegawai.reduce((acc, r) => acc + r.izin, 0);
  const totalSakit = rekapPegawai.reduce((acc, r) => acc + r.sakit, 0);
  const totalAlpha = rekapPegawai.reduce((acc, r) => acc + r.alpha, 0);
  const totalRecorded =
    totalHadir + totalTerlambat + totalIzin + totalSakit + totalAlpha;

  return {
    periode: params.periode,
    label_periode: label,
    start_date: startDate,
    end_date: endDate,
    ringkasan: {
      total_pegawai: users.length,
      total_hadir: totalHadir,
      total_terlambat: totalTerlambat,
      total_izin: totalIzin,
      total_sakit: totalSakit,
      total_alpha: totalAlpha,
      total_jurnal: jurnalList.length,
      total_pengajuan_pending: pengajuanRes.count || 0,
      total_koreksi: logRes.count || 0,
      rata_kehadiran: totalRecorded
        ? Math.round(((totalHadir + totalTerlambat) / totalRecorded) * 100)
        : 0,
      rata_kedisiplinan: totalRecorded
        ? Math.round((totalHadir / totalRecorded) * 100)
        : 0,
    },
    rekap_pegawai: rekapPegawai,
    detail_presensi: presensiList,
    detail_jurnal: jurnalList,
  };
}
