export type UserRole = "guru" | "staff" | "admin" | "kepala_sekolah";

export type AttendanceStatus =
  | "hadir"
  | "terlambat"
  | "izin"
  | "sakit"
  | "alpha";

export type LeaveType = "izin" | "sakit";

export type LeaveValidationStatus = "pending" | "disetujui" | "ditolak";

export interface ScheduleSlot {
  hari: string;
  jam: string;
  kelas?: string;
}

export interface UserRecord {
  id: string;
  nip_nuptk: string;
  nama_lengkap: string;
  email: string;
  password_hash?: string;
  role: UserRole;
  jabatan: string | null;
  mata_pelajaran: string | null;
  jadwal_mengajar: ScheduleSlot[];
  status_aktif: boolean;
  created_at: string;
  updated_at: string;
}

export type PublicUser = Omit<UserRecord, "password_hash">;

export interface PresensiRecord {
  id: string;
  guru_id: string;
  tanggal: string; // YYYY-MM-DD
  waktu_masuk: string | null; // HH:MM:SS or HH:MM
  waktu_pulang: string | null;
  status_kehadiran: AttendanceStatus;
  keterangan: string | null;
  is_corrected: boolean;
  created_at: string;
  updated_at: string;
  guru?: Pick<
    PublicUser,
    "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
  >;
}

export interface JurnalRecord {
  id: string;
  presensi_id: string | null;
  guru_id: string;
  tanggal: string;
  kelas: string;
  mata_pelajaran: string;
  materi_pembelajaran: string;
  catatan_kelas: string | null;
  created_at: string;
  guru?: Pick<
    PublicUser,
    "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
  >;
}

export interface PengajuanIzinRecord {
  id: string;
  guru_id: string;
  jenis_pengajuan: LeaveType;
  tanggal_mulai: string;
  tanggal_selesai: string;
  alasan: string;
  lampiran_url: string | null;
  lampiran_nama: string | null;
  status_validasi: LeaveValidationStatus;
  validated_by: string | null;
  catatan_admin: string | null;
  created_at: string;
  updated_at: string;
  guru?: Pick<
    PublicUser,
    "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
  >;
  validator?: Pick<PublicUser, "id" | "nama_lengkap"> | null;
}

export interface LogKoreksiRecord {
  id: string;
  presensi_id: string;
  admin_id: string;
  data_sebelumnya: Record<string, unknown>;
  data_sesudahnya: Record<string, unknown>;
  alasan_koreksi: string;
  waktu_koreksi: string;
  admin?: Pick<PublicUser, "id" | "nama_lengkap" | "email"> | null;
  presensi?: {
    id: string;
    tanggal: string;
    guru_id: string;
    guru?: Pick<
      PublicUser,
      "id" | "nama_lengkap" | "nip_nuptk" | "role"
    > | null;
  } | null;
}

export interface SessionPayload {
  sub: string;
  email: string;
  nama_lengkap: string;
  role: UserRole;
  nip_nuptk: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: Record<string, string[]>;
}
