import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}(:\d{2})?$/;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Email atau NIP/NUPTK wajib diisi."),
  password: z.string().min(1, "Password wajib diisi."),
});

export const scheduleSlotSchema = z.object({
  hari: z.string().trim().min(1, "Hari wajib diisi"),
  jam: z.string().trim().min(1, "Jam wajib diisi"),
  kelas: z.string().trim().optional(),
});

export const createUserSchema = z.object({
  nip_nuptk: z
    .string()
    .trim()
    .min(4, "NIP / NUPTK minimal 4 karakter.")
    .max(30, "NIP / NUPTK maksimal 30 karakter."),
  nama_lengkap: z
    .string()
    .trim()
    .min(2, "Nama lengkap wajib diisi.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  email: z.string().trim().email("Format email tidak valid.").max(100),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter.")
    .max(100),
  role: z.enum(["guru", "staff", "admin", "kepala_sekolah"]),
  jabatan: z.string().trim().max(100).optional().nullable(),
  mata_pelajaran: z.string().trim().max(100).optional().nullable(),
  jadwal_mengajar: z.array(scheduleSlotSchema).optional().default([]),
  status_aktif: z.boolean().optional().default(true),
});

export const updateUserSchema = z.object({
  nip_nuptk: z.string().trim().min(4).max(30).optional(),
  nama_lengkap: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email("Format email tidak valid.").max(100).optional(),
  password: z
    .string()
    .min(6, "Password baru minimal 6 karakter.")
    .max(100)
    .optional()
    .or(z.literal("")),
  role: z.enum(["guru", "staff", "admin", "kepala_sekolah"]).optional(),
  jabatan: z.string().trim().max(100).optional().nullable(),
  mata_pelajaran: z.string().trim().max(100).optional().nullable(),
  jadwal_mengajar: z.array(scheduleSlotSchema).optional(),
  status_aktif: z.boolean().optional(),
});

export const createPresensiSchema = z.object({
  tanggal: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD.").optional(),
  waktu_masuk: z
    .string()
    .regex(timeRegex, "Format jam masuk harus HH:MM.")
    .optional(),
  waktu_pulang: z
    .string()
    .regex(timeRegex, "Format jam pulang harus HH:MM.")
    .optional()
    .nullable()
    .or(z.literal("")),
  keterangan: z.string().trim().max(500).optional().nullable(),
  // Optional simultaneous journal (PRD Business Rule #2)
  jurnal: z
    .object({
      kelas: z.string().trim().min(1, "Kelas / unit wajib diisi.").max(50),
      mata_pelajaran: z
        .string()
        .trim()
        .min(1, "Mata pelajaran / divisi wajib diisi.")
        .max(100),
      materi_pembelajaran: z
        .string()
        .trim()
        .min(3, "Materi / deskripsi aktivitas minimal 3 karakter.")
        .max(2000),
      catatan_kelas: z.string().trim().max(1000).optional().nullable(),
    })
    .optional(),
});

export const presensiPulangSchema = z.object({
  waktu_pulang: z
    .string()
    .regex(timeRegex, "Format jam pulang harus HH:MM.")
    .optional(),
  keterangan: z.string().trim().max(500).optional().nullable(),
});

export const createJurnalSchema = z.object({
  presensi_id: z.string().uuid().optional().nullable(),
  tanggal: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD.").optional(),
  kelas: z.string().trim().min(1, "Kelas / unit wajib diisi.").max(50),
  mata_pelajaran: z
    .string()
    .trim()
    .min(1, "Mata pelajaran / divisi wajib diisi.")
    .max(100),
  materi_pembelajaran: z
    .string()
    .trim()
    .min(3, "Materi / aktivitas harian minimal 3 karakter.")
    .max(2000),
  catatan_kelas: z.string().trim().max(1000).optional().nullable(),
});

export const updateJurnalSchema = z.object({
  kelas: z.string().trim().min(1).max(50).optional(),
  mata_pelajaran: z.string().trim().min(1).max(100).optional(),
  materi_pembelajaran: z.string().trim().min(3).max(2000).optional(),
  catatan_kelas: z.string().trim().max(1000).optional().nullable(),
});

export const createPengajuanSchema = z
  .object({
    jenis_pengajuan: z.enum(["izin", "sakit"]),
    tanggal_mulai: z.string().regex(dateRegex, "Format tanggal mulai harus YYYY-MM-DD."),
    tanggal_selesai: z
      .string()
      .regex(dateRegex, "Format tanggal selesai harus YYYY-MM-DD."),
    alasan: z
      .string()
      .trim()
      .min(5, "Alasan pengajuan minimal 5 karakter.")
      .max(1000),
    lampiran_url: z.string().trim().max(1000).optional().nullable(),
    lampiran_nama: z.string().trim().max(255).optional().nullable(),
  })
  .refine((data) => data.tanggal_selesai >= data.tanggal_mulai, {
    message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
    path: ["tanggal_selesai"],
  });

export const validasiPengajuanSchema = z
  .object({
    status_validasi: z.enum(["disetujui", "ditolak"]),
    catatan_admin: z.string().trim().max(1000).optional().nullable(),
  })
  .refine(
    (data) =>
      data.status_validasi === "disetujui" ||
      (data.catatan_admin && data.catatan_admin.trim().length >= 3),
    {
      message: "Catatan/alasan penolakan wajib diisi minimal 3 karakter.",
      path: ["catatan_admin"],
    }
  );

export const koreksiPresensiSchema = z.object({
  presensi_id: z.string().uuid().optional(),
  guru_id: z.string().uuid("ID pegawai tidak valid.").optional(),
  tanggal: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD.").optional(),
  status_kehadiran: z.enum(["hadir", "terlambat", "izin", "sakit", "alpha"]),
  waktu_masuk: z
    .string()
    .regex(timeRegex, "Format jam masuk harus HH:MM.")
    .optional()
    .nullable()
    .or(z.literal("")),
  waktu_pulang: z
    .string()
    .regex(timeRegex, "Format jam pulang harus HH:MM.")
    .optional()
    .nullable()
    .or(z.literal("")),
  keterangan: z.string().trim().max(500).optional().nullable(),
  alasan_koreksi: z
    .string()
    .trim()
    .min(5, "Alasan koreksi wajib diisi minimal 5 karakter.")
    .max(1000),
});
