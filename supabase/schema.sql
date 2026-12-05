-- ============================================================================
-- Sistem Informasi Pengelolaan Data Absensi
-- SMA Terbuka Smart Sukses School
-- Database Schema untuk Supabase (PostgreSQL)
-- Mengacu pada PRD.md (D1 - D5) + dukungan Guru, Staff, Admin, Kepala Sekolah
-- ============================================================================

-- Aktifkan ekstensi UUID & pgcrypto
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUM TYPES
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('guru', 'staff', 'admin', 'kepala_sekolah');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.attendance_status AS ENUM ('hadir', 'terlambat', 'izin', 'sakit', 'alpha');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.leave_type AS ENUM ('izin', 'sakit');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.leave_validation_status AS ENUM ('pending', 'disetujui', 'ditolak');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================================
-- 2. HELPER TRIGGER UNTUK updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 3. D1: TABEL PENGGUNA (users_guru)
-- Menyimpan Guru, Staff, Admin Sekolah, dan Kepala Sekolah
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users_guru (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nip_nuptk VARCHAR(30) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role public.user_role NOT NULL DEFAULT 'guru',
  jabatan VARCHAR(100) DEFAULT 'Guru Mata Pelajaran',
  mata_pelajaran VARCHAR(100),
  jadwal_mengajar JSONB DEFAULT '[]'::jsonb,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_guru_role ON public.users_guru(role);
CREATE INDEX IF NOT EXISTS idx_users_guru_status_aktif ON public.users_guru(status_aktif);

DROP TRIGGER IF EXISTS trg_users_guru_updated_at ON public.users_guru;
CREATE TRIGGER trg_users_guru_updated_at
  BEFORE UPDATE ON public.users_guru
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. D2: TABEL PRESENSI HARIAN (presensi)
-- Aturan Bisnis #1: Satu pegawai maksimal 1 entri presensi per tanggal
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.presensi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guru_id UUID NOT NULL REFERENCES public.users_guru(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL,
  waktu_masuk TIME,
  waktu_pulang TIME,
  status_kehadiran public.attendance_status NOT NULL,
  keterangan TEXT,
  is_corrected BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_presensi_guru_tanggal UNIQUE (guru_id, tanggal)
);

CREATE INDEX IF NOT EXISTS idx_presensi_tanggal ON public.presensi(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_presensi_guru_tanggal ON public.presensi(guru_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_presensi_status ON public.presensi(status_kehadiran);

DROP TRIGGER IF EXISTS trg_presensi_updated_at ON public.presensi;
CREATE TRIGGER trg_presensi_updated_at
  BEFORE UPDATE ON public.presensi
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. D3: TABEL JURNAL MENGAJAR / AKTIVITAS HARIAN (jurnal_mengajar)
-- Aturan Bisnis #2: Dapat terhubung ke presensi_id atau diisi terpisah di hari kerja
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.jurnal_mengajar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presensi_id UUID REFERENCES public.presensi(id) ON DELETE SET NULL,
  guru_id UUID NOT NULL REFERENCES public.users_guru(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL,
  kelas VARCHAR(50) NOT NULL,
  mata_pelajaran VARCHAR(100) NOT NULL,
  materi_pembelajaran TEXT NOT NULL,
  catatan_kelas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jurnal_guru_tanggal ON public.jurnal_mengajar(guru_id, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_jurnal_presensi_id ON public.jurnal_mengajar(presensi_id);

-- ============================================================================
-- 6. D4: TABEL PENGAJUAN IZIN / SAKIT (pengajuan_izin)
-- Aturan Bisnis #4: Pengajuan disetujui otomatis sinkron ke tabel presensi
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.pengajuan_izin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guru_id UUID NOT NULL REFERENCES public.users_guru(id) ON DELETE RESTRICT,
  jenis_pengajuan public.leave_type NOT NULL,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  alasan TEXT NOT NULL,
  lampiran_url TEXT,
  lampiran_nama VARCHAR(255),
  status_validasi public.leave_validation_status NOT NULL DEFAULT 'pending',
  validated_by UUID REFERENCES public.users_guru(id) ON DELETE SET NULL,
  catatan_admin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_pengajuan_tanggal CHECK (tanggal_selesai >= tanggal_mulai)
);

CREATE INDEX IF NOT EXISTS idx_pengajuan_guru_id ON public.pengajuan_izin(guru_id);
CREATE INDEX IF NOT EXISTS idx_pengajuan_status ON public.pengajuan_izin(status_validasi);
CREATE INDEX IF NOT EXISTS idx_pengajuan_tanggal ON public.pengajuan_izin(tanggal_mulai DESC);

DROP TRIGGER IF EXISTS trg_pengajuan_izin_updated_at ON public.pengajuan_izin;
CREATE TRIGGER trg_pengajuan_izin_updated_at
  BEFORE UPDATE ON public.pengajuan_izin
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. D5: TABEL LOG KOREKSI PRESENSI (log_koreksi)
-- Aturan Bisnis #3: Audit trail wajib, tidak boleh dihapus / diubah
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.log_koreksi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presensi_id UUID NOT NULL REFERENCES public.presensi(id) ON DELETE RESTRICT,
  admin_id UUID NOT NULL REFERENCES public.users_guru(id) ON DELETE RESTRICT,
  data_sebelumnya JSONB NOT NULL,
  data_sesudahnya JSONB NOT NULL,
  alasan_koreksi TEXT NOT NULL,
  waktu_koreksi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_log_koreksi_waktu ON public.log_koreksi(waktu_koreksi DESC);
CREATE INDEX IF NOT EXISTS idx_log_koreksi_presensi_id ON public.log_koreksi(presensi_id);

-- Cegah UPDATE dan DELETE pada log_koreksi di level database (Immutable Audit Trail)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'log_koreksi bersifat immutable dan tidak dapat diubah atau dihapus';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_log_koreksi_update ON public.log_koreksi;
CREATE TRIGGER trg_prevent_log_koreksi_update
  BEFORE UPDATE OR DELETE ON public.log_koreksi
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- Akses dari Next.js API server menggunakan SUPABASE_SERVICE_ROLE_KEY (bypass RLS)
-- Mengaktifkan RLS melindungi database dari akses anon key langsung dari browser
-- ============================================================================
ALTER TABLE public.users_guru ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presensi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurnal_mengajar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengajuan_izin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_koreksi ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 9. SUPABASE STORAGE BUCKET UNTUK LAMPIRAN SURAT IZIN / SAKIT
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lampiran-izin',
  'lampiran-izin',
  FALSE,
  5242880, -- 5 MB
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;
