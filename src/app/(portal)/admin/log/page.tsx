"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch } from "@/lib/api-client";
import { AttendanceBadge, Badge } from "@/components/ui/Badge";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { formatDateID, formatDateTimeID, formatTimeShort } from "@/lib/utils";
import type { AttendanceStatus, LogKoreksiRecord } from "@/types/database";

export default function AdminLogPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<LogKoreksiRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiFetch<{ logs: LogKoreksiRecord[] }>(
        "/api/koreksi/logs"
      );
      setLogs(data.logs);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat log audit koreksi.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadLogs();
    }, 0);
    return () => clearTimeout(id);
  }, [loadLogs]);

  const renderStatus = (val: unknown) => {
    const s = String(val || "");
    if (["hadir", "terlambat", "izin", "sakit", "alpha"].includes(s)) {
      return <AttendanceBadge status={s as AttendanceStatus} />;
    }
    return <Badge variant="neutral">{s || "-"}</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Audit Koreksi Presensi"
        subtitle="Jejak audit permanen (D5: log_koreksi) yang tidak dapat diubah maupun dihapus sesuai Aturan Bisnis #3."
        actions={
          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        }
      />

      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#4f9a1a]" />
        <span>
          Tabel <code>log_koreksi</code> dilindungi trigger database{" "}
          <b>Immutable Audit Trail</b> pada Supabase sehingga riwayat perubahan
          terjamin keasliannya.
        </span>
      </div>

      <Card>
        {loading ? (
          <TableSkeleton rows={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Waktu Koreksi</th>
                  <th className="px-3.5 py-3">Pegawai & Tgl Presensi</th>
                  <th className="px-3.5 py-3">Perubahan Status & Jam</th>
                  <th className="px-3.5 py-3">Alasan Koreksi</th>
                  <th className="rounded-tr-lg px-3.5 py-3">Admin Pelaksana</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {logs.length ? (
                  logs.map((l) => {
                    const before = l.data_sebelumnya || {};
                    const after = l.data_sesudahnya || {};
                    return (
                      <tr
                        key={l.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-3.5 py-3 whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400">
                          {formatDateTimeID(l.waktu_koreksi)}
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {l.presensi?.guru?.nama_lengkap || "-"}
                          </p>
                          <p className="text-xs text-slate-400">
                            Presensi: {formatDateID(l.presensi?.tanggal)}
                          </p>
                        </td>
                        <td className="px-3.5 py-3 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {renderStatus(before.status_kehadiran)}
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            {renderStatus(after.status_kehadiran)}
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            Jam:{" "}
                            {formatTimeShort(before.waktu_masuk as string)}–
                            {formatTimeShort(before.waktu_pulang as string)} →{" "}
                            <b>
                              {formatTimeShort(after.waktu_masuk as string)}–
                              {formatTimeShort(after.waktu_pulang as string)}
                            </b>
                          </p>
                        </td>
                        <td className="max-w-xs px-3.5 py-3 text-xs text-slate-700 dark:text-slate-200">
                          {l.alasan_koreksi}
                        </td>
                        <td className="px-3.5 py-3 text-xs">
                          <p className="font-semibold text-[#0b2a6b] dark:text-blue-300">
                            {l.admin?.nama_lengkap || "-"}
                          </p>
                          <p className="text-slate-400">{l.admin?.email || ""}</p>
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
                      Belum ada riwayat koreksi presensi. Koreksi pertama oleh
                      Admin akan otomatis tercatat di sini.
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
