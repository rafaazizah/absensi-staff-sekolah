"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpenText,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch } from "@/lib/api-client";
import { AttendanceBadge, RoleBadge } from "@/components/ui/Badge";
import { Card, PageHeader, StatCard, TableSkeleton } from "@/components/ui/StatCard";
import {
  exportLaporanToExcel,
  exportLaporanToPDF,
} from "@/lib/export/report-exporter";
import {
  formatDateID,
  formatTimeShort,
  getCurrentMonthWIB,
  getTodayWIB,
} from "@/lib/utils";
import type { LaporanResult } from "@/lib/services/laporan.service";
import type { PublicUser } from "@/types/database";

export default function LaporanPage() {
  const { toast } = useToast();

  const [periode, setPeriode] = useState<"harian" | "bulanan" | "semester">(
    "bulanan"
  );
  const [tanggal, setTanggal] = useState(getTodayWIB());
  const [bulan, setBulan] = useState(getCurrentMonthWIB());
  const [semester, setSemester] = useState(() => {
    const now = getTodayWIB();
    const y = now.slice(0, 4);
    const m = Number(now.slice(5, 7));
    return m >= 7 ? `${y}-ganjil` : `${y}-genap`;
  });
  const [roleFilter, setRoleFilter] = useState("all");
  const [guruFilter, setGuruFilter] = useState("");
  const [activeTab, setActiveTab] = useState<"rekap" | "presensi" | "jurnal">(
    "rekap"
  );

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [report, setReport] = useState<LaporanResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ users: PublicUser[] }>("/api/users?status=aktif")
      .then(({ data }) =>
        setUsers(
          data.users.filter((u) => u.role === "guru" || u.role === "staff")
        )
      )
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ periode, role: roleFilter });
      if (periode === "harian") qs.set("tanggal", tanggal);
      if (periode === "bulanan") qs.set("bulan", bulan);
      if (periode === "semester") qs.set("semester", semester);
      if (guruFilter) qs.set("guru_id", guruFilter);

      const { data } = await apiFetch<LaporanResult>(
        `/api/laporan?${qs.toString()}`
      );
      setReport(data);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat data laporan.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [periode, tanggal, bulan, semester, roleFilter, guruFilter, toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadReport();
    }, 0);
    return () => clearTimeout(id);
  }, [loadReport]);

  const currentYear = Number(getTodayWIB().slice(0, 4));
  const semesterOptions = [
    { value: `${currentYear}-ganjil`, label: `Semester Ganjil ${currentYear} (Jul–Des)` },
    { value: `${currentYear}-genap`, label: `Semester Genap ${currentYear} (Jan–Jun)` },
    { value: `${currentYear - 1}-ganjil`, label: `Semester Ganjil ${currentYear - 1}` },
    { value: `${currentYear - 1}-genap`, label: `Semester Genap ${currentYear - 1}` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Rekapitulasi Kehadiran"
        subtitle="Agregasi menyeluruh D1–D5 (Pegawai, Presensi, Jurnal, Izin, Log Koreksi) untuk bahan evaluasi & Raker Kepala Sekolah."
        actions={
          <>
            <button
              type="button"
              disabled={!report}
              onClick={() => {
                if (report) {
                  exportLaporanToPDF(report);
                  toast("File PDF laporan berhasil diunduh.", "success");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2a6b] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#16408f] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>Ekspor PDF</span>
            </button>
            <button
              type="button"
              disabled={!report}
              onClick={() => {
                if (report) {
                  exportLaporanToExcel(report);
                  toast("File Excel (.xlsx) laporan berhasil diunduh.", "success");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4f9a1a] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#3f8214] disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak</span>
            </button>
          </>
        }
      />

      {/* Filter Panel */}
      <Card className="no-print">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Jenis Periode
            </label>
            <select
              value={periode}
              onChange={(e) =>
                setPeriode(e.target.value as "harian" | "bulanan" | "semester")
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            >
              <option value="harian">Harian</option>
              <option value="bulanan">Bulanan</option>
              <option value="semester">Semester</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {periode === "harian"
                ? "Pilih Tanggal"
                : periode === "bulanan"
                  ? "Pilih Bulan"
                  : "Pilih Semester"}
            </label>
            {periode === "harian" && (
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            )}
            {periode === "bulanan" && (
              <input
                type="month"
                value={bulan}
                onChange={(e) => setBulan(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            )}
            {periode === "semester" && (
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              >
                {semesterOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Kategori Pegawai
            </label>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setGuruFilter("");
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            >
              <option value="all">Semua Guru & Staff</option>
              <option value="guru">Hanya Guru</option>
              <option value="staff">Hanya Staff</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Filter Individu (Opsional)
            </label>
            <select
              value={guruFilter}
              onChange={(e) => setGuruFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            >
              <option value="">Semua Pegawai</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama_lengkap}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Summary KPIs */}
      {report && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Total Pegawai"
            value={report.ringkasan.total_pegawai}
            accent="navy"
            icon={<Users className="h-4 w-4" />}
          />
          <StatCard
            label="Rata-rata Kehadiran"
            value={`${report.ringkasan.rata_kehadiran}%`}
            hint={`${report.ringkasan.total_hadir + report.ringkasan.total_terlambat} kehadiran`}
            accent="green"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <StatCard
            label="Kedisiplinan Tepat Waktu"
            value={`${report.ringkasan.rata_kedisiplinan}%`}
            hint={`${report.ringkasan.total_terlambat} keterlambatan`}
            accent="amber"
            icon={<Clock className="h-4 w-4" />}
          />
          <StatCard
            label="Jurnal Tercatat"
            value={report.ringkasan.total_jurnal}
            accent="sky"
            icon={<BookOpenText className="h-4 w-4" />}
          />
          <StatCard
            label="Total Koreksi Audit"
            value={report.ringkasan.total_koreksi}
            hint={`${report.ringkasan.total_pengajuan_pending} izin pending`}
            accent="rose"
            icon={<ShieldAlert className="h-4 w-4" />}
          />
        </div>
      )}

      {/* Tabbed Report Preview */}
      <Card>
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-700/80">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0b2a6b] dark:text-white">
              SMA Terbuka Smart Sukses School — Laporan Rekapitulasi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {report
                ? `${report.label_periode} (${report.start_date} s/d ${report.end_date}) • Kedisiplinan = Hadir tepat waktu ÷ total hari tercatat.`
                : "Memuat laporan..."}
            </p>
          </div>
          <div className="no-print flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900/60">
            {[
              { id: "rekap", label: "Rekap Pegawai" },
              {
                id: "presensi",
                label: `Detail Presensi (${report?.detail_presensi.length || 0})`,
              },
              {
                id: "jurnal",
                label: `Jurnal (${report?.detail_jurnal.length || 0})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setActiveTab(t.id as "rekap" | "presensi" | "jurnal")
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? "bg-[#0b2a6b] text-white"
                    : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : activeTab === "rekap" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3 py-3">Pegawai</th>
                  <th className="px-3 py-3">Peran</th>
                  <th className="px-3 py-3 text-center">Hadir</th>
                  <th className="px-3 py-3 text-center">Telat</th>
                  <th className="px-3 py-3 text-center">Izin</th>
                  <th className="px-3 py-3 text-center">Sakit</th>
                  <th className="px-3 py-3 text-center">Alpa</th>
                  <th className="px-3 py-3 text-center">Jurnal</th>
                  <th className="px-3 py-3 text-center">Kehadiran</th>
                  <th className="rounded-tr-lg px-3 py-3 text-center">
                    Kedisiplinan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {report?.rekap_pegawai.length ? (
                  report.rekap_pegawai.map((r) => (
                    <tr
                      key={r.guru.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {r.guru.nama_lengkap}
                        </p>
                        <p className="text-xs text-slate-400">
                          {r.guru.mata_pelajaran || r.guru.jabatan || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <RoleBadge role={r.guru.role} />
                      </td>
                      <td className="px-3 py-3 text-center font-semibold text-emerald-700 dark:text-emerald-300">
                        {r.hadir}
                      </td>
                      <td className="px-3 py-3 text-center font-semibold text-amber-600 dark:text-amber-300">
                        {r.terlambat}
                      </td>
                      <td className="px-3 py-3 text-center">{r.izin}</td>
                      <td className="px-3 py-3 text-center">{r.sakit}</td>
                      <td className="px-3 py-3 text-center font-semibold text-rose-600 dark:text-rose-400">
                        {r.alpha}
                      </td>
                      <td className="px-3 py-3 text-center">{r.total_jurnal}</td>
                      <td className="px-3 py-3 text-center font-bold text-[#0b2a6b] dark:text-blue-300">
                        {r.total_hari ? `${r.persentase_kehadiran}%` : "-"}
                      </td>
                      <td className="px-3 py-3 text-center font-bold text-[#4f9a1a] dark:text-[#7cb518]">
                        {r.total_hari ? `${r.persentase_kedisiplinan}%` : "-"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Tidak ada data pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === "presensi" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Pegawai</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3">Masuk</th>
                  <th className="px-3.5 py-3">Pulang</th>
                  <th className="rounded-tr-lg px-3.5 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {report?.detail_presensi.length ? (
                  report.detail_presensi.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-xs font-medium">
                        {formatDateID(p.tanggal)}
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold">
                        {p.guru?.nama_lengkap || "-"}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <AttendanceBadge
                          status={p.status_kehadiran}
                          isCorrected={p.is_corrected}
                        />
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-xs">
                        {formatTimeShort(p.waktu_masuk)}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-xs">
                        {formatTimeShort(p.waktu_pulang)}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-slate-500">
                        {p.keterangan || "-"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada rekaman presensi pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Pegawai</th>
                  <th className="px-3.5 py-3">Kelas / Unit</th>
                  <th className="px-3.5 py-3">Mapel / Divisi</th>
                  <th className="rounded-tr-lg px-3.5 py-3">
                    Materi / Aktivitas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {report?.detail_jurnal.length ? (
                  report.detail_jurnal.map((j) => (
                    <tr key={j.id}>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-xs font-medium">
                        {formatDateID(j.tanggal)}
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold">
                        {j.guru?.nama_lengkap || "-"}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs font-semibold text-[#0b2a6b] dark:text-blue-300">
                        {j.kelas}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs">
                        {j.mata_pelajaran}
                      </td>
                      <td className="max-w-md px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {j.materi_pembelajaran}
                        {j.catatan_kelas && (
                          <div className="mt-0.5 text-slate-400">
                            Catatan: {j.catatan_kelas}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada jurnal tercatat pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
