-- ============================================================================
-- Seed Data Awal — SMA Terbuka Smart Sukses School
-- Jalankan setelah supabase/schema.sql di Supabase SQL Editor
--
-- Akun Demo (Password):
--   Admin Sekolah  : admin@smartsukses.sch.id      / admin123
--   Kepala Sekolah : kepsek@smartsukses.sch.id     / kepsek123
--   Guru (contoh)  : ahmad.fauzi@smartsukses.sch.id / guru123
--   Staff (contoh) : budi.santoso@smartsukses.sch.id / staff123
-- ============================================================================

INSERT INTO public.users_guru (nip_nuptk, nama_lengkap, email, password_hash, role, jabatan, mata_pelajaran, jadwal_mengajar, status_aktif)
VALUES
  -- Admin Sekolah & Kepala Sekolah
  ('198501010001', 'Admin Sekolah', 'admin@smartsukses.sch.id', '$2b$10$88B4R9obQ3cRaVmf2jX6DO58iQgboG0eVSSE1QHzTct0VffwLyqW6', 'admin', 'Administrator Sistem', NULL, '[]'::jsonb, TRUE),
  ('197805120001', 'Ibu Yenny Tundoong, M.Pd', 'kepsek@smartsukses.sch.id', '$2b$10$0efRpP4cBW0VHsa5W9aN1O6ptgH7ftVXrLkVV0ReX33pCvm8WIJfO', 'kepala_sekolah', 'Kepala Sekolah', NULL, '[]'::jsonb, TRUE),

  -- Staff Sekolah
  ('199103140001', 'Budi Santoso', 'budi.santoso@smartsukses.sch.id', '$2b$10$STN0R.8QP8JlFmgOveasJuVHYJm3OIu/KSYnT4b6lyaouj8Fw5PG.', 'staff', 'Staff Tata Usaha', 'Tata Usaha & Administrasi', '[{"hari":"Senin","jam":"12:00-16:30"},{"hari":"Selasa","jam":"12:00-16:30"},{"hari":"Rabu","jam":"12:00-16:30"},{"hari":"Kamis","jam":"12:00-16:30"}]'::jsonb, TRUE),
  ('199408210002', 'Dewi Lestari', 'dewi.lestari@smartsukses.sch.id', '$2b$10$STN0R.8QP8JlFmgOveasJuVHYJm3OIu/KSYnT4b6lyaouj8Fw5PG.', 'staff', 'Staff Operator Dapodik', 'Operasional & Akademik', '[{"hari":"Senin","jam":"12:00-16:30"},{"hari":"Selasa","jam":"12:00-16:30"},{"hari":"Rabu","jam":"12:00-16:30"},{"hari":"Kamis","jam":"12:00-16:30"}]'::jsonb, TRUE),

  -- 12 Guru SMA Terbuka Smart Sukses School
  ('19880000', 'Ahmad Fauzi, S.Pd', 'ahmad.fauzi@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Matematika', '[{"hari":"Senin","jam":"12:30-14:30","kelas":"XI IPA 1"},{"hari":"Rabu","jam":"13:00-15:00","kelas":"XII IPA 1"}]'::jsonb, TRUE),
  ('19880137', 'Siti Rahmawati, S.Pd', 'siti.rahmawati@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Bahasa Inggris', '[{"hari":"Senin","jam":"12:30-14:30","kelas":"X IPS 1"},{"hari":"Selasa","jam":"13:00-15:00","kelas":"XI IPS 1"}]'::jsonb, TRUE),
  ('19880274', 'Hasan Basri, Lc', 'hasan.basri@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Bahasa Arab', '[{"hari":"Selasa","jam":"12:30-14:30","kelas":"X IPA 1"},{"hari":"Kamis","jam":"13:00-15:00","kelas":"XI IPA 1"}]'::jsonb, TRUE),
  ('19880411', 'Nur Aini, S.Pd.I', 'nur.aini@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Tilawah', '[{"hari":"Senin","jam":"12:30-14:00","kelas":"X IPA 1"},{"hari":"Rabu","jam":"12:30-14:00","kelas":"X IPS 1"}]'::jsonb, TRUE),
  ('19880548', 'Ibrahim, S.Ag', 'ibrahim@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Tahfiz', '[{"hari":"Selasa","jam":"12:30-14:30","kelas":"XI IPA 1"},{"hari":"Kamis","jam":"12:30-14:30","kelas":"XII IPA 1"}]'::jsonb, TRUE),
  ('19880685', 'Rina Marlina, S.Pd', 'rina.marlina@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Bahasa Indonesia', '[{"hari":"Senin","jam":"14:00-16:00","kelas":"XI IPS 1"},{"hari":"Kamis","jam":"12:30-14:30","kelas":"X IPS 1"}]'::jsonb, TRUE),
  ('19880822', 'Dedi Kurniawan, S.Kom', 'dedi.kurniawan@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Informatika', '[{"hari":"Selasa","jam":"12:30-14:30","kelas":"XII IPA 1"},{"hari":"Rabu","jam":"14:00-16:00","kelas":"XI IPA 1"}]'::jsonb, TRUE),
  ('19880959', 'Fitriani, S.Si', 'fitriani@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'IPA', '[{"hari":"Senin","jam":"12:30-14:30","kelas":"X IPA 1"},{"hari":"Rabu","jam":"12:30-14:30","kelas":"XI IPA 1"}]'::jsonb, TRUE),
  ('19881096', 'Yusuf Maulana, S.Pd', 'yusuf.maulana@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'IPS', '[{"hari":"Selasa","jam":"14:00-16:00","kelas":"X IPS 1"},{"hari":"Kamis","jam":"12:30-14:30","kelas":"XI IPS 1"}]'::jsonb, TRUE),
  ('19881233', 'Laila Hidayati, S.Pd', 'laila.hidayati@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'PPKn', '[{"hari":"Senin","jam":"14:00-15:30","kelas":"XII IPS 1"},{"hari":"Rabu","jam":"14:00-15:30","kelas":"XII IPA 1"}]'::jsonb, TRUE),
  ('19881370', 'Zaki Mubarak, S.Pd.I', 'zaki.mubarak@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Praktik Ibadah', '[{"hari":"Selasa","jam":"12:30-14:00","kelas":"X IPS 1"},{"hari":"Kamis","jam":"14:00-15:30","kelas":"XI IPA 1"}]'::jsonb, TRUE),
  ('19881507', 'Mega Putri, S.Pd', 'mega.putri@smartsukses.sch.id', '$2b$10$YcVWpzy7NZGLYj9H4gOoQ.U/xtiVALvInWo6pJiO7vObGdyxlavyu', 'guru', 'Guru Mata Pelajaran', 'Seni Budaya', '[{"hari":"Rabu","jam":"12:30-14:30","kelas":"XII IPS 1"},{"hari":"Kamis","jam":"14:00-16:00","kelas":"X IPA 1"}]'::jsonb, TRUE)
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- Seed Contoh Presensi & Jurnal 7 Hari Terakhir (idempotent)
-- ============================================================================
DO $$
DECLARE
  u RECORD;
  d DATE;
  p_id UUID;
  v_status public.attendance_status;
  v_masuk TIME;
  v_pulang TIME;
  day_offset INT;
  h INT;
BEGIN
  FOR u IN
    SELECT id, nama_lengkap, role, COALESCE(mata_pelajaran, jabatan, 'Umum') AS mapel
    FROM public.users_guru
    WHERE role IN ('guru', 'staff') AND status_aktif = TRUE
  LOOP
    FOR day_offset IN 1..7 LOOP
      d := CURRENT_DATE - day_offset;
      -- Lewati hari Jumat-Minggu agar sesuai pola KBM Senin-Kamis (atau hanya Sabtu-Minggu)
      IF EXTRACT(ISODOW FROM d) <= 5 THEN
        h := abs(hashtext(u.id::text || d::text)) % 100;
        IF h < 72 THEN
          v_status := 'hadir';
          v_masuk := make_time(12, 5 + (h % 20), 0);
          v_pulang := make_time(16, 5 + (h % 15), 0);
        ELSIF h < 84 THEN
          v_status := 'terlambat';
          v_masuk := make_time(12, 35 + (h % 20), 0);
          v_pulang := make_time(16, 10, 0);
        ELSIF h < 91 THEN
          v_status := 'izin';
          v_masuk := NULL;
          v_pulang := NULL;
        ELSIF h < 96 THEN
          v_status := 'sakit';
          v_masuk := NULL;
          v_pulang := NULL;
        ELSE
          v_status := 'alpha';
          v_masuk := NULL;
          v_pulang := NULL;
        END IF;

        INSERT INTO public.presensi (guru_id, tanggal, waktu_masuk, waktu_pulang, status_kehadiran, keterangan)
        VALUES (
          u.id,
          d,
          v_masuk,
          v_pulang,
          v_status,
          CASE WHEN v_status IN ('hadir', 'terlambat') THEN 'Presensi tercatat via sistem' ELSE NULL END
        )
        ON CONFLICT (guru_id, tanggal) DO NOTHING
        RETURNING id INTO p_id;

        IF p_id IS NOT NULL AND v_status IN ('hadir', 'terlambat') THEN
          INSERT INTO public.jurnal_mengajar (presensi_id, guru_id, tanggal, kelas, mata_pelajaran, materi_pembelajaran, catatan_kelas)
          VALUES (
            p_id,
            u.id,
            d,
            CASE WHEN u.role = 'staff' THEN 'Unit Operasional' ELSE 'XI IPA 1' END,
            u.mapel,
            CASE WHEN u.role = 'staff' THEN 'Pelayanan administrasi & rekap berkas harian ' || u.mapel
                 ELSE 'Pembahasan materi ' || u.mapel || ' dan latihan evaluasi' END,
            'Kegiatan berjalan tertib dan kondusif'
          );
        END IF;
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- Seed 2 contoh pengajuan izin/sakit berstatus pending & 1 disetujui
INSERT INTO public.pengajuan_izin (guru_id, jenis_pengajuan, tanggal_mulai, tanggal_selesai, alasan, lampiran_nama, status_validasi)
SELECT id, 'sakit', CURRENT_DATE + 1, CURRENT_DATE + 2, 'Demam tinggi, anjuran istirahat dari dokter klinik', 'surat-keterangan-dokter.pdf', 'pending'
FROM public.users_guru WHERE email = 'fitriani@smartsukses.sch.id'
AND NOT EXISTS (SELECT 1 FROM public.pengajuan_izin WHERE alasan LIKE 'Demam tinggi%');

INSERT INTO public.pengajuan_izin (guru_id, jenis_pengajuan, tanggal_mulai, tanggal_selesai, alasan, lampiran_nama, status_validasi)
SELECT id, 'izin', CURRENT_DATE + 3, CURRENT_DATE + 3, 'Menghadiri acara keluarga di luar kota', 'surat-izin-keluarga.pdf', 'pending'
FROM public.users_guru WHERE email = 'laila.hidayati@smartsukses.sch.id'
AND NOT EXISTS (SELECT 1 FROM public.pengajuan_izin WHERE alasan LIKE 'Menghadiri acara keluarga%');
