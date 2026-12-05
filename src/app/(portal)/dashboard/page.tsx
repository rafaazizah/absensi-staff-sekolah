"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpenText,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FilePenLine,
  RefreshCw,
  UserCheck,
  UserX,
} from "lucide-react";
import { useAuthUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch } from "@/lib/api-client";
import { AttendanceBadge, RoleBadge } from "@/components/ui/Badge";
import { Card, PageHeader, StatCard, TableSkeleton } from "@/components/ui/StatCard";
import { formatDateID, formatTimeShort } from "@/lib/utils";
import type { JurnalRecord, PresensiRecord, PublicUser } from "@/types/database";

interface DashboardData {
  today: string;
  current_month: string;
  kpi: {
    hadir: number;
    terlambat: number;
    izin: number;
    sakit: number;
    alpha: number;
    belum_absen: number;
    total_pegawai: number;
    pending_izin: number;
    jurnal_hari_ini: number;
  };
  today_rows: Array<{
    guru: Pick<
      PublicUser,
      "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
    >;
    presensi: PresensiRecord | null;
    jurnal: JurnalRecord[];
  }>;
  monthly_rates: Array<{
    guru: Pick<
      PublicUser,
      "id" | "nip_nuptk" | "nama_lengkap" | "role" | "jabatan" | "mata_pelajaran"
    >;
    total_hari: number;
    hadir: number;
    tepat_waktu: number;
    persentase_kehadiran: number;
    persentase_kedisiplinan: number;
  }>;
}

export default function DashboardPage() {
  const user = useAuthUser();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const isPersonal = user.role === "guru" || user.role === "staff";

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<DashboardData>("/api/dashboard");
      setData(res.data);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat data dashboard.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const myToday = isPersonal ? data?.today_rows[0] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isPersonal ? "Dashboard Kehadiran Saya" : "Dashboard Kehadiran Sekolah"}
        subtitle={
          data
            ? `Status langsung hari ini, ${formatDateID(data.today, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}`
            : "Memuat ringkasan presensi dan jurnal terkini..."
        }
        actions={
          <>
            {isPersonal && (
              <Link
                href="/absensi"
                className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3f8214]"
              >
                <CalendarCheck2 className="h-4 w-4" />
                <span>Isi Absensi</span>
              </Link>
            )}
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Muat Ulang</span>
            </button>
          </>
        }
      />

      {/* Personal Quick Status Banner for Guru / Staff */}
      {isPersonal && data && (
        <Card className="border-l-4 border-l-[#4f9a1a] bg-gradient-to-r from-emerald-50/70 via-white to-white dark:from-emerald-950/30 dark:via-[#101b36] dark:to-[#101b36]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4f9a1a] uppercase dark:text-[#7cb518]">
                Status Anda Hari Ini
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                <AttendanceBadge
                  status={myToday?.presensi?.status_kehadiran}
                  isCorrected={myToday?.presensi?.is_corrected}
                />
                {myToday?.presensi?.waktu_masuk && (
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    Masuk: <b>{formatTimeShort(myToday.presensi.waktu_masuk)} WIB</b>
                  </span>
                )}
                {myToday?.presensi?.waktu_pulang && (
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    • Pulang:{" "}
                    <b>{formatTimeShort(myToday.presensi.waktu_pulang)} WIB</b>
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {myToday?.presensi
                  ? myToday.presensi.waktu_pulang
                    ? "Presensi masuk & pulang hari ini sudah lengkap."
                    : "Jangan lupa mencatat absen pulang dan jurnal kegiatan hari ini."
                  : "Anda belum mengisi presensi hari ini. Jam masuk tepat waktu sebelum 12:30 WIB."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/absensi"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2a6b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#16408f]"
              >
                <CalendarCheck2 className="h-4 w-4" />
                <span>
                  {myToday?.presensi && !myToday.presensi.waktu_pulang
                    ? "Absen Pulang"
                    : "Buka Presensi"}
                </span>
              </Link>
              <Link
                href="/jurnal"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <BookOpenText className="h-4 w-4" />
                <span>Tambah Jurnal</span>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Hadir Tepat Waktu"
          value={data ? data.kpi.hadir : "-"}
          accent="green"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Terlambat"
          value={data ? data.kpi.terlambat : "-"}
          accent="amber"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Izin / Sakit"
          value={data ? data.kpi.izin + data.kpi.sakit : "-"}
          hint={data ? `${data.kpi.izin} Izin • ${data.kpi.sakit} Sakit` : undefined}
          accent="sky"
          icon={<FilePenLine className="h-4 w-4" />}
        />
        <StatCard
          label="Alpa"
          value={data ? data.kpi.alpha : "-"}
          accent="rose"
          icon={<UserX className="h-4 w-4" />}
        />
        <StatCard
          label="Belum Absen"
          value={data ? data.kpi.belum_absen : "-"}
          accent="slate"
          icon={<AlertCircle className="h-4 w-4" />}
        />
        <StatCard
          label={isPersonal ? "Izin Pending" : "Antrean Izin"}
          value={data ? data.kpi.pending_izin : "-"}
          hint={
            data ? `${data.kpi.jurnal_hari_ini} Jurnal hari ini` : undefined
          }
          accent="navy"
          icon={<UserCheck className="h-4 w-4" />}
        />
      </div>

      {/* Today's Attendance & Journal Table */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0b2a6b] dark:text-white">
              {isPersonal
                ? "Catatan Kehadiran & Jurnal Hari Ini"
                : "Pantauan Kehadiran & Jurnal Hari Ini"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan guru dan staf aktif beserta ringkasan aktivitas hari ini.
            </p>
          </div>
          {!isPersonal && data && data.kpi.pending_izin > 0 && user.role === "admin" && (
            <Link
              href="/admin/verifikasi"
              className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-900/50 dark:text-amber-200"
            >
              {data.kpi.pending_izin} pengajuan izin menunggu verifikasi →
            </Link>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Pegawai</th>
                  <th className="px-3.5 py-3">Peran & Mapel/Divisi</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3">Masuk</th>
                  <th className="px-3.5 py-3">Pulang</th>
                  <th className="rounded-tr-lg px-3.5 py-3">
                    Jurnal / Aktivitas Hari Ini
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {data?.today_rows.length ? (
                  data.today_rows.map((row) => (
                    <tr
                      key={row.guru.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {row.guru.nama_lengkap}
                        </p>
                        <p className="text-xs text-slate-400">
                          {row.guru.nip_nuptk}
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <RoleBadge role={row.guru.role} />
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {row.guru.mata_pelajaran || row.guru.jabatan || "-"}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <AttendanceBadge
                          status={row.presensi?.status_kehadiran}
                          isCorrected={row.presensi?.is_corrected}
                        />
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs font-semibold">
                        {formatTimeShort(row.presensi?.waktu_masuk)}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs font-semibold">
                        {formatTimeShort(row.presensi?.waktu_pulang)}
                      </td>
                      <td className="max-w-xs px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {row.jurnal.length > 0 ? (
                          <div className="space-y-1">
                            {row.jurnal.map((j) => (
                              <div key={j.id}>
                                <span className="font-semibold text-[#0b2a6b] dark:text-blue-300">
                                  [{j.kelas}]
                                </span>{" "}
                                {j.materi_pembelajaran}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada data pegawai aktif.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Monthly Attendance & Discipline Bars */}
      <Card>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-bold text-[#0b2a6b] dark:text-white">
            Persentase Kehadiran Bulan Berjalan
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Rasio kehadiran (hadir + terlambat) dan kedisiplinan tepat waktu
            terhadap total hari tercatat bulan ini.
          </p>
        </div>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : (
          <div className="space-y-3.5">
            {data?.monthly_rates.map((item) => (
              <div
                key={item.guru.id}
                className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12 sm:gap-4"
              >
                <div className="sm:col-span-4">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {item.guru.nama_lengkap}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.hadir}/{item.total_hari} hari hadir • Disiplin:{" "}
                    {item.persentase_kedisiplinan}%
                  </p>
                </div>
                <div className="sm:col-span-6">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#16408f] to-[#7cb518] transition-all duration-500"
                      style={{ width: `${item.persentase_kehadiran}%` }}
                    />
                  </div>
                </div>
                <div className="text-right text-sm font-bold text-[#0b2a6b] sm:col-span-2 dark:text-lime-300">
                  {item.persentase_kehadiran}%
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
