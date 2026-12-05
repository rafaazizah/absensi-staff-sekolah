import type {
  AttendanceStatus,
  LeaveValidationStatus,
  UserRole,
} from "@/types/database";

export const SCHOOL_INFO = {
  name: "SMA Terbuka Smart Sukses School",
  shortName: "Smart Sukses School",
  systemName: "Sistem Informasi Absensi & Jurnal",
  timezone: "Asia/Jakarta",
  lateThreshold: process.env.ATTENDANCE_LATE_THRESHOLD || "12:30",
};

export const SESSION_COOKIE_NAME = "sss_absensi_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export const ROLE_LABELS: Record<UserRole, string> = {
  guru: "Guru",
  staff: "Staff",
  admin: "Admin Sekolah",
  kepala_sekolah: "Kepala Sekolah",
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  terlambat: "Terlambat",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpa",
};

export const LEAVE_STATUS_LABELS: Record<LeaveValidationStatus, string> = {
  pending: "Menunggu",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
};

export const ALLOWED_UPLOAD_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const STORAGE_BUCKET_LAMPIRAN = "lampiran-izin";
