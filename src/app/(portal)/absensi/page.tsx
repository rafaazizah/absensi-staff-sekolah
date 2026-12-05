"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpenText,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  LogOut as CheckoutIcon,
  ShieldAlert,
} from "lucide-react";
import { useAuthUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { AttendanceBadge } from "@/components/ui/Badge";
import { Card, PageHeader } from "@/components/ui/StatCard";
import {
  formatDateID,
  formatTimeShort,
  getCurrentTimeWIB,
  getTodayWIB,
} from "@/lib/utils";
import type { PresensiRecord } from "@/types/database";

export default function AbsensiPage() {
  const user = useAuthUser();
  const { toast } = useToast();

  const [todayDate, setTodayDate] = useState("");
  const [todayRecord, setTodayRecord] = useState<PresensiRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Check-in form
  const [waktuMasuk, setWaktuMasuk] = useState("");
  const [waktuPulang, setWaktuPulang] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [includeJurnal, setIncludeJurnal] = useState(true);
  const [kelas, setKelas] = useState(
    user.role === "staff" ? "Unit Operasional" : "XI IPA 1"
  );
  const [mapel, setMapel] = useState(
    user.mata_pelajaran || user.jabatan || "Umum"
  );
  const [materi, setMateri] = useState("");
  const [catatanKelas, setCatatanKelas] = useState("");

  // Check-out time
  const [checkoutTime, setCheckoutTime] = useState("");

  const loadToday = useCallback(async () => {
    setLoading(true);
    const t = getTodayWIB();
    setTodayDate(t);
    setWaktuMasuk(getCurrentTimeWIB());
    setCheckoutTime(getCurrentTimeWIB());
    try {
      const { data } = await apiFetch<{ presensi: PresensiRecord[] }>(
        `/api/presensi?tanggal=${t}`
      );
      setTodayRecord(data.presensi[0] || null);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memeriksa status presensi.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadToday();
    }, 0);
    return () => clearTimeout(id);
  }, [loadToday]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        tanggal: todayDate,
        waktu_masuk: waktuMasuk,
        waktu_pulang: waktuPulang || undefined,
        keterangan: keterangan.trim() || undefined,
      };
      if (includeJurnal && materi.trim()) {
        payload.jurnal = {
          kelas: kelas.trim(),
          mata_pelajaran: mapel.trim(),
          materi_pembelajaran: materi.trim(),
          catatan_kelas: catatanKelas.trim() || undefined,
        };
      }

      const { message } = await apiFetch("/api/presensi", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast(message || "Absensi berhasil dicatat!", "success");
      setMateri("");
      setCatatanKelas("");
      setKeterangan("");
      await loadToday();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal menyimpan presensi.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    if (!todayRecord) return;
    setSubmitting(true);
    try {
      const { message } = await apiFetch(
        `/api/presensi/${todayRecord.id}/pulang`,
        {
          method: "PATCH",
          body: JSON.stringify({ waktu_pulang: checkoutTime || getCurrentTimeWIB() }),
        }
      );
      toast(message || "Absen pulang berhasil dicatat!", "success");
      await loadToday();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mencatat absen pulang.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Isi Absensi Harian"
        subtitle={
          todayDate
            ? `Pencatatan kehadiran & jurnal untuk ${formatDateID(todayDate, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}`
            : "Memuat tanggal hari ini..."
        }
      />

      {loading ? (
        <Card>
          <div className="h-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </Card>
      ) : todayRecord ? (
        <div className="space-y-5">
          {/* Status Card when already checked in */}
          <Card className="border-l-4 border-l-[#4f9a1a]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                  <h2 className="font-heading text-lg font-bold">
                    Absensi Hari Ini Sudah Tercatat
                  </h2>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Sistem menolak pengisian ganda pada tanggal yang sama (Aturan
                  Bisnis #1). Hubungi Admin Sekolah jika memerlukan koreksi
                  data.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-sm">
                  <AttendanceBadge
                    status={todayRecord.status_kehadiran}
                    isCorrected={todayRecord.is_corrected}
                  />
                  <span>
                    Jam Masuk:{" "}
                    <b className="font-mono">
                      {formatTimeShort(todayRecord.waktu_masuk)} WIB
                    </b>
                  </span>
                  <span>
                    Jam Pulang:{" "}
                    <b className="font-mono">
                      {formatTimeShort(todayRecord.waktu_pulang)}{" "}
                      {todayRecord.waktu_pulang ? "WIB" : ""}
                    </b>
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Check-out Section if waktu_pulang is still null and status is hadir/terlambat */}
          {!todayRecord.waktu_pulang &&
            (todayRecord.status_kehadiran === "hadir" ||
              todayRecord.status_kehadiran === "terlambat") && (
              <Card>
                <h3 className="font-heading text-base font-bold text-[#0b2a6b] dark:text-white">
                  Catat Absen Pulang
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Absen pulang akan memperbarui rekaman presensi masuk Anda hari
                  ini.
                </p>
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <div>
                    <label
                      htmlFor="checkoutTime"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Jam Pulang (WIB)
                    </label>
                    <input
                      id="checkoutTime"
                      type="time"
                      value={checkoutTime}
                      onChange={(e) => setCheckoutTime(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckOut}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0b2a6b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16408f] disabled:opacity-60"
                  >
                    <CheckoutIcon className="h-4 w-4" />
                    <span>
                      {submitting ? "Menyimpan..." : "Konfirmasi Absen Pulang"}
                    </span>
                  </button>
                </div>
              </Card>
            )}
        </div>
      ) : (
        <form onSubmit={handleCheckIn} className="space-y-5">
          {/* Info Banner */}
          <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-xs text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-300" />
            <div>
              <p className="font-semibold">Ketentuan Jam Masuk SMA Terbuka</p>
              <p className="mt-0.5 leading-relaxed">
                Jam masuk tepat waktu maksimal pukul <b>12:30 WIB</b>. Pengisian
                di atas 12:30 otomatis dicatat sebagai status <b>Terlambat</b>.
                Anda dapat mengosongkan jam pulang terlebih dahulu lalu
                melengkapinya saat selesai bertugas.
              </p>
            </div>
          </div>

          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#4f9a1a]" />
              <h2 className="font-heading text-base font-bold text-[#0b2a6b] dark:text-white">
                Formulir Presensi Masuk
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={todayDate}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                />
              </div>
              <div>
                <label
                  htmlFor="waktuMasuk"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Jam Masuk (WIB) *
                </label>
                <input
                  id="waktuMasuk"
                  type="time"
                  required
                  value={waktuMasuk}
                  onChange={(e) => setWaktuMasuk(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] focus:ring-2 focus:ring-[#7cb518]/30 dark:border-slate-700 dark:bg-slate-900/70"
                />
              </div>
              <div>
                <label
                  htmlFor="waktuPulang"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Jam Pulang (opsional)
                </label>
                <input
                  id="waktuPulang"
                  type="time"
                  value={waktuPulang}
                  onChange={(e) => setWaktuPulang(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] focus:ring-2 focus:ring-[#7cb518]/30 dark:border-slate-700 dark:bg-slate-900/70"
                />
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="keterangan"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Catatan Kehadiran (opsional)
              </label>
              <input
                id="keterangan"
                type="text"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Hadir bertugas di ruang kelas / ruang TU"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] focus:ring-2 focus:ring-[#7cb518]/30 dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </Card>

          {/* Simultaneous Teaching Journal / Activity Card (Business Rule #2) */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookOpenText className="h-5 w-5 text-[#0b2a6b] dark:text-blue-300" />
                <div>
                  <h2 className="font-heading text-base font-bold text-[#0b2a6b] dark:text-white">
                    {user.role === "staff"
                      ? "Isi Log Aktivitas Hari Ini Sekaligus"
                      : "Isi Jurnal Mengajar Sekaligus"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Opsional — Anda juga dapat menambahkan jurnal secara terpisah
                    nanti di menu Jurnal.
                  </p>
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={includeJurnal}
                  onChange={(e) => setIncludeJurnal(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#4f9a1a]"
                />
                <span>Sertakan</span>
              </label>
            </div>

            {includeJurnal && (
              <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700/80">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kelas"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {user.role === "staff" ? "Unit / Lokasi Tugas" : "Kelas"} *
                    </label>
                    <input
                      id="kelas"
                      type="text"
                      required={includeJurnal}
                      value={kelas}
                      onChange={(e) => setKelas(e.target.value)}
                      placeholder="Contoh: XI IPA 1 atau Tata Usaha"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mapel"
                      className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {user.role === "staff"
                        ? "Divisi / Bidang"
                        : "Mata Pelajaran"}{" "}
                      *
                    </label>
                    <input
                      id="mapel"
                      type="text"
                      required={includeJurnal}
                      value={mapel}
                      onChange={(e) => setMapel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="materi"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {user.role === "staff"
                      ? "Deskripsi Aktivitas Harian *"
                      : "Materi Pembelajaran / Kegiatan *"}
                  </label>
                  <textarea
                    id="materi"
                    rows={3}
                    required={includeJurnal}
                    value={materi}
                    onChange={(e) => setMateri(e.target.value)}
                    placeholder="Tuliskan pokok bahasan materi atau aktivitas yang dikerjakan hari ini..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="catatanKelas"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Catatan Kelas / Kendala (opsional)
                  </label>
                  <input
                    id="catatanKelas"
                    type="text"
                    value={catatanKelas}
                    onChange={(e) => setCatatanKelas(e.target.value)}
                    placeholder="Contoh: Semua siswa hadir dan aktif berdiskusi"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
                  />
                </div>
              </div>
            )}
          </Card>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f8214] disabled:opacity-60"
            >
              <CalendarCheck2 className="h-4 w-4" />
              <span>{submitting ? "Menyimpan..." : "Simpan Absensi Harian"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
