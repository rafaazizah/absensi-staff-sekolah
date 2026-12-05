"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Paperclip,
  XCircle,
} from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Badge, LeaveStatusBadge, RoleBadge } from "@/components/ui/Badge";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import { formatDateID } from "@/lib/utils";
import type { PengajuanIzinRecord } from "@/types/database";

export default function AdminVerifikasiPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [list, setList] = useState<PengajuanIzinRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<PengajuanIzinRecord | null>(null);
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const { data } = await apiFetch<{ pengajuan: PengajuanIzinRecord[] }>(
        `/api/pengajuan${qs}`
      );
      setList(data.pengajuan);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat daftar pengajuan.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const handleOpenAttachment = async (path: string) => {
    try {
      const { data } = await apiFetch<{ url: string }>(
        `/api/upload?path=${encodeURIComponent(path)}`
      );
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal membuka file lampiran.",
        "error"
      );
    }
  };

  const handleValidate = async (decision: "disetujui" | "ditolak") => {
    if (!selected) return;
    if (decision === "ditolak" && catatan.trim().length < 3) {
      toast("Catatan/alasan penolakan wajib diisi minimal 3 karakter.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const { message } = await apiFetch(
        `/api/pengajuan/${selected.id}/validasi`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status_validasi: decision,
            catatan_admin: catatan.trim() || null,
          }),
        }
      );
      toast(message || "Validasi berhasil disimpan.", "success");
      setSelected(null);
      setCatatan("");
      await loadData();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memproses validasi.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = list.filter((x) => x.status_validasi === "pending").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifikasi Pengajuan Izin / Sakit"
        subtitle="Periksa lampiran bukti, lalu setujui atau tolak. Pengajuan yang disetujui otomatis disinkronkan ke tabel presensi."
        actions={
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
            {[
              { id: "all", label: "Semua" },
              { id: "pending", label: `Menunggu (${pendingCount})` },
              { id: "disetujui", label: "Disetujui" },
              { id: "ditolak", label: "Ditolak" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.id
                    ? "bg-[#0b2a6b] text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      <Card>
        {loading ? (
          <TableSkeleton rows={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Pegawai</th>
                  <th className="px-3.5 py-3">Rentang Tanggal</th>
                  <th className="px-3.5 py-3">Kategori</th>
                  <th className="px-3.5 py-3">Alasan & Bukti</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="rounded-tr-lg px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {list.length ? (
                  list.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {r.guru?.nama_lengkap || "-"}
                        </p>
                        {r.guru?.role && (
                          <div className="mt-1">
                            <RoleBadge role={r.guru.role} />
                          </div>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs font-medium">
                        {formatDateID(r.tanggal_mulai)}
                        {r.tanggal_selesai !== r.tanggal_mulai && (
                          <div className="text-slate-400">
                            s/d {formatDateID(r.tanggal_selesai)}
                          </div>
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge variant="info">
                          {r.jenis_pengajuan === "sakit" ? "Sakit" : "Izin"}
                        </Badge>
                      </td>
                      <td className="max-w-xs px-3.5 py-3 text-xs">
                        <p className="text-slate-700 dark:text-slate-200">
                          {r.alasan}
                        </p>
                        {r.lampiran_url ? (
                          <button
                            type="button"
                            onClick={() => handleOpenAttachment(r.lampiran_url!)}
                            className="mt-1 inline-flex items-center gap-1 font-semibold text-[#0b2a6b] hover:underline dark:text-blue-300"
                          >
                            <Paperclip className="h-3 w-3" />
                            <span>{r.lampiran_nama || "Buka Lampiran"}</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ) : r.lampiran_nama ? (
                          <p className="mt-1 text-slate-400">
                            Lampiran: {r.lampiran_nama}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3.5 py-3">
                        <LeaveStatusBadge status={r.status_validasi} />
                        {r.catatan_admin && (
                          <p className="mt-1 max-w-[180px] text-[11px] text-slate-500 dark:text-slate-400">
                            Catatan: {r.catatan_admin}
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        {r.status_validasi === "pending" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(r);
                              setCatatan("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4f9a1a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3f8214]"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            <span>Periksa</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Selesai
                          </span>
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
                      Tidak ada pengajuan izin/sakit pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Validasi Pengajuan Izin / Sakit"
        subtitle="Persetujuan akan otomatis mengisi status Izin/Sakit di tabel presensi pada rentang tanggal tersebut."
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/60">
              <p className="font-bold text-[#0b2a6b] dark:text-white">
                {selected.guru?.nama_lengkap}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Kategori:{" "}
                <b className="uppercase">{selected.jenis_pengajuan}</b> •{" "}
                {formatDateID(selected.tanggal_mulai)}
                {selected.tanggal_selesai !== selected.tanggal_mulai
                  ? ` s/d ${formatDateID(selected.tanggal_selesai)}`
                  : ""}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {selected.alasan}
              </p>
              {selected.lampiran_url && (
                <button
                  type="button"
                  onClick={() => handleOpenAttachment(selected.lampiran_url!)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0b2a6b] shadow-xs ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Lihat Lampiran ({selected.lampiran_nama})</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="catatanAdmin"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Catatan Admin (wajib diisi jika menolak)
              </label>
              <textarea
                id="catatanAdmin"
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Dokumen lengkap, izin disetujui / Lampiran kurang jelas..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleValidate("ditolak")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" />
                <span>Tolak</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleValidate("disetujui")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4f9a1a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f8214] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Setujui & Sinkronkan</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
