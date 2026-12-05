"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, FileWarning } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch } from "@/lib/api-client";
import { AttendanceBadge } from "@/components/ui/Badge";
import { Card, PageHeader, StatCard, TableSkeleton } from "@/components/ui/StatCard";
import { formatDateID, formatTimeShort, getCurrentMonthWIB } from "@/lib/utils";
import type { JurnalRecord, PresensiRecord } from "@/types/database";

export default function RiwayatPage() {
  const { toast } = useToast();
  const [bulan, setBulan] = useState(getCurrentMonthWIB());
  const [presensi, setPresensi] = useState<PresensiRecord[]>([]);
  const [jurnal, setJurnal] = useState<JurnalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, jRes] = await Promise.all([
        apiFetch<{ presensi: PresensiRecord[] }>(`/api/presensi?bulan=${bulan}`),
        apiFetch<{ jurnal: JurnalRecord[] }>(`/api/jurnal?bulan=${bulan}`),
      ]);
      setPresensi(pRes.data.presensi);
      setJurnal(jRes.data.jurnal);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat riwayat presensi.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [bulan, toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const count = (s: string) =>
    presensi.filter((p) => p.status_kehadiran === s).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Kehadiran Saya"
        subtitle="Rekam jejak presensi harian beserta jurnal yang tertaut setiap bulan."
        actions={
          <div className="flex items-center gap-2">
            <label
              htmlFor="riwayatBulan"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Periode Bulan:
            </label>
            <input
              id="riwayatBulan"
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard
          label="Hadir Tepat Waktu"
          value={count("hadir")}
          accent="green"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Terlambat"
          value={count("terlambat")}
          accent="amber"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Izin / Sakit"
          value={count("izin") + count("sakit")}
          accent="sky"
          icon={<Calendar className="h-4 w-4" />}
        />
        <StatCard
          label="Alpa"
          value={count("alpha")}
          accent="rose"
          icon={<FileWarning className="h-4 w-4" />}
        />
      </div>

      <Card>
        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3">Masuk</th>
                  <th className="px-3.5 py-3">Pulang</th>
                  <th className="rounded-tr-lg px-3.5 py-3">
                    Jurnal / Keterangan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {presensi.length ? (
                  presensi.map((p) => {
                    const dayJurnals = jurnal.filter(
                      (j) => j.tanggal === p.tanggal
                    );
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3.5 py-3 whitespace-nowrap font-medium">
                          {formatDateID(p.tanggal)}
                        </td>
                        <td className="px-3.5 py-3">
                          <AttendanceBadge
                            status={p.status_kehadiran}
                            isCorrected={p.is_corrected}
                          />
                        </td>
                        <td className="px-3.5 py-3 font-mono text-xs font-semibold">
                          {formatTimeShort(p.waktu_masuk)}
                        </td>
                        <td className="px-3.5 py-3 font-mono text-xs font-semibold">
                          {formatTimeShort(p.waktu_pulang)}
                        </td>
                        <td className="max-w-md px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {dayJurnals.length > 0 ? (
                            <div className="space-y-1">
                              {dayJurnals.map((j) => (
                                <p key={j.id}>
                                  <span className="font-semibold text-[#0b2a6b] dark:text-blue-300">
                                    [{j.kelas} • {j.mata_pelajaran}]
                                  </span>{" "}
                                  {j.materi_pembelajaran}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <span>{p.keterangan || "-"}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Tidak ada catatan presensi pada bulan yang dipilih.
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
