# Sistem Informasi Pengelolaan Data Absensi & Jurnal
**SMA Terbuka Smart Sukses School**

Aplikasi web manajemen absensi **Guru, Staff, Admin Sekolah, dan Kepala Sekolah** yang dirancang berdasarkan [PRD.md](./PRD.md), dibangun dengan **Next.js (App Router + TypeScript + Tailwind CSS)**, database & storage **Supabase (PostgreSQL)**, dan siap di-deploy ke **Vercel**.

---

## Arsitektur & Fitur Utama

| Modul PRD | Deskripsi | Endpoint REST API |
| :--- | :--- | :--- |
| **1.0 Kelola Data Pengguna (`D1: users_guru`)** | Autentikasi JWT HTTP-only cookie, RBAC (`guru`, `staff`, `admin`, `kepala_sekolah`), CRUD guru & staf, jadwal mengajar JSON, aktif/nonaktif akun. | `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/users`, `/api/users/[id]` |
| **2.1 Presensi Harian (`D2: presensi`)** | Check-in harian anti-duplikasi (`UNIQUE(guru_id, tanggal)`), deteksi terlambat otomatis (`> 12:30 WIB`), dan Absen Pulang yang memperbarui baris presensi hari yang sama. | `/api/presensi`, `/api/presensi/[id]/pulang` |
| **2.2 Jurnal Mengajar / Aktivitas (`D3: jurnal_mengajar`)** | Pencatatan jurnal simultan saat presensi maupun terpisah di hari kerja, lengkap dengan kelas/unit, mapel/divisi, materi, dan catatan. | `/api/jurnal`, `/api/jurnal/[id]` |
| **3.0 Validasi Izin / Sakit (`D4: pengajuan_izin`)** | Pengajuan izin/sakit dengan unggah lampiran PDF/gambar ke **Supabase Storage** (`lampiran-izin`), antrean verifikasi Admin, dan **sinkronisasi otomatis** ke `presensi` saat disetujui. | `/api/upload`, `/api/pengajuan`, `/api/pengajuan/[id]/validasi` |
| **4.0 Koreksi & Jejak Audit (`D5: log_koreksi`)** | Koreksi presensi keliru/terlewat oleh Admin yang wajib disertai alasan dan otomatis menulis **Immutable Audit Trail** (dilindungi trigger database agar tidak bisa diubah/dihapus). | `/api/koreksi`, `/api/koreksi/logs` |
| **5.0 Cetak Rekapitulasi & Dashboard** | Agregasi data `D1`–`D5` periode **Harian, Bulanan, Semester**, filter peran/pegawai, serta ekspor **PDF (jsPDF)**, **Excel (.xlsx / SheetJS)**, dan **Cetak**. | `/api/dashboard`, `/api/laporan`, `/api/health` |

---

## Panduan Setup Supabase & Menjalankan Lokal

### 1. Buat Project & Database di Supabase
1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan buat project baru (disarankan region **Singapore / ap-southeast-1** agar dekat dengan Vercel `sin1`).
2. Buka menu **SQL Editor** → salin dan jalankan isi file `supabase/schema.sql`.
   - File ini membuat 5 tabel (`users_guru`, `presensi`, `jurnal_mengajar`, `pengajuan_izin`, `log_koreksi`), index, constraint anti-duplikasi, trigger immutable audit trail, RLS, serta storage bucket `lampiran-izin`.
3. *(Opsional untuk data awal)* Jalankan isi file `supabase/seed.sql` di **SQL Editor** untuk mengisi 12 Guru, 2 Staff, 1 Admin, 1 Kepala Sekolah, serta contoh presensi, jurnal, dan pengajuan izin.

### 2. Konfigurasi Environment Variable
Salin `.env.example` menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Isi nilai dari **Supabase Dashboard → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."
JWT_SECRET="buat-string-acak-minimal-32-karakter"
ATTENDANCE_LATE_THRESHOLD="12:30"
```

### 3. Jalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000 di browser.

### Akun Seed Awal (`supabase/seed.sql`)

| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin Sekolah** | `admin@smartsukses.sch.id` | `admin123` |
| **Kepala Sekolah** | `kepsek@smartsukses.sch.id` | `kepsek123` |
| **Guru** | `ahmad.fauzi@smartsukses.sch.id` | `guru123` |
| **Staff** | `budi.santoso@smartsukses.sch.id` | `staff123` |

---

## Panduan Hosting ke Vercel

1. Push repository ini ke GitHub / GitLab / Bitbucket.
2. Buka [Vercel](https://vercel.com) → **Add New Project** → pilih repository ini.
3. Pada bagian **Environment Variables**, masukkan seluruh variabel dari `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `ATTENDANCE_LATE_THRESHOLD` (`12:30`)
4. Klik **Deploy**. File `vercel.json` sudah dikonfigurasi ke region Singapura (`sin1`) untuk latensi terendah di Indonesia.
5. Setelah deploy selesai, buka `https://<domain-anda>/api/health` untuk memastikan koneksi ke Supabase berstatus `"healthy"`.
