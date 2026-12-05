# Product Requirements Document (PRD)
**Nama Proyek:** Sistem Informasi Pengelolaan Data Absensi SMA Terbuka Smart Sukses School  
**Versi:** 1.0  
**Target Pengguna Dokumen:** AI Coding Assistant / Software Engineer  
**Sumber Rancangan:** Dokumen Analisis Perancangan Sistem Informasi (APSI) - Kelompok 17  

---

## 1. Ringkasan Eksekutif & Tujuan Sistem
Sistem Informasi Pengelolaan Data Absensi dirancang untuk mendigitalisasi dan mengotomatisasi pencatatan kehadiran guru, staf, pelaporan jurnal mengajar/aktivitas harian, manajemen pengajuan izin/sakit, koreksi data absensi, serta pembuatan laporan rekapitulasi pada **SMA Terbuka Smart Sukses School**. 

**Tujuan Utama:**
1. Memudahkan guru & staf melakukan presensi harian (masuk/pulang) dan mencatat jurnal mengajar/aktivitas secara terintegrasi.
2. Menyediakan alur digital untuk pengajuan dan validasi izin/sakit beserta lampiran bukti.
3. Memberikan kontrol penuh kepada Admin Sekolah untuk mengelola data pengguna serta melakukan koreksi presensi dengan pencatatan audit (*log*).
4. Menyediakan laporan rekapitulasi kehadiran (harian, bulanan, semester) secara akurat dan siap cetak/ekspor (PDF/Excel) untuk Kepala Sekolah.

---

## 2. Aktor & Hak Akses (Role-Based Access Control)

| Kode Aktor | Nama Peran | Deskripsi & Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **A-01** | **Guru / Staff** | Melakukan login, mencatat presensi harian (masuk/pulang), mengisi jurnal mengajar/aktivitas, mengajukan permohonan izin/sakit, serta menerima notifikasi status presensi dan status pengajuan izin. |
| **A-02** | **Admin Sekolah** | Melakukan manajemen data pengguna (CRUD), memantau daftar antrean izin, memvalidasi (menyetujui/menolak) pengajuan izin/sakit, melakukan entri koreksi data presensi yang keliru/terlewat, dan memantau log aktivitas sistem. |
| **A-03** | **Kepala Sekolah** | Mengakses, memfilter, dan mencetak laporan rekapitulasi kehadiran guru & staf (harian, bulanan, dan semester) untuk kebutuhan evaluasi. |

---

## 3. Arsitektur Proses & Spesifikasi Fungsional (Berdasarkan DFD)

### Modul 1.0: Kelola Data Pengguna (`1.0 KELOLA DATA PENGGUNA`)
- **Aktor Terkait:** Admin Sekolah (A-02), Guru/Staff (A-01).
- **Data Store:** `D1: TABEL GURU` (`users_guru`).

### Modul 2.0: Pencatatan Presensi & Jurnal Mengajar (`2.0 PENCATATAN PRESENSI & JURNAL MENGAJAR`)
- **Sub-modul 2.1:** Pencatatan Presensi Harian (`D2: presensi`).
- **Sub-modul 2.2:** Pencatatan Jurnal Mengajar / Aktivitas (`D3: jurnal_mengajar`).

### Modul 3.0: Validasi Pengajuan Izin/Sakit (`3.0 VALIDASI PENGAJUAN IZIN/SAKIT`)
- **Data Store:** `D4: pengajuan_izin` + sinkronisasi otomatis ke `D2: presensi`.

### Modul 4.0: Koreksi Data / Verifikasi Presensi (`4.0 KOREKSI DATA / VERIFIKASI PRESENSI`)
- **Data Store:** `D2: presensi` (Update) + `D5: log_koreksi` (Write, immutable audit trail).

### Modul 5.0: Cetak Rekapitulasi (`5.0 CETAK REKAPITULASI`)
- **Data Store:** `D1` sampai `D5` (Read-Only aggregation), ekspor PDF & Excel.
