"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileUp, Paperclip, Send } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Badge, LeaveStatusBadge } from "@/components/ui/Badge";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { formatDateID, getTodayWIB } from "@/lib/utils";
import type { LeaveType, PengajuanIzinRecord } from "@/types/database";

export default function IzinPage() {
  const { toast } = useToast();

  const [list, setList] = useState<PengajuanIzinRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [jenis, setJenis] = useState<LeaveType>("izin");
  const [tanggalMulai, setTanggalMulai] = useState(getTodayWIB());
  const [tanggalSelesai, setTanggalSelesai] = useState(getTodayWIB());
  const [alasan, setAlasan] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiFetch<{ pengajuan: PengajuanIzinRecord[] }>(
        "/api/pengajuan"
      );
      setList(data.pengajuan);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat data pengajuan.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadList();
    }, 0);
    return () => clearTimeout(id);
  }, [loadList]);

  const handleOpenAttachment = async (path: string) => {
    try {
      const { data } = await apiFetch<{ url: string }>(
        `/api/upload?path=${encodeURIComponent(path)}`
      );
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal membuka lampiran.",
        "error"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tanggalSelesai < tanggalMulai) {
      toast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.", "error");
      return;
    }

    setSubmitting(true);
    try {
      let lampiranUrl: string | null = null;
      let lampiranNama: string | null = null;

      // Unggah file ke Supabase Storage jika ada lampiran
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        const uploadRes = await apiFetch<{ path: string; filename: string }>(
          "/api/upload",
          {
            method: "POST",
            body: fd,
          }
        );
        lampiranUrl = uploadRes.data.path;
        lampiranNama = uploadRes.data.filename;
      }

      const { message } = await apiFetch("/api/pengajuan", {
        method: "POST",
        body: JSON.stringify({
          jenis_pengajuan: jenis,
          tanggal_mulai: tanggalMulai,
          tanggal_selesai: tanggalSelesai,
          alasan: alasan.trim(),
          lampiran_url: lampiranUrl,
          lampiran_nama: lampiranNama,
        }),
      });

      toast(message || "Pengajuan berhasil dikirim.", "success");
      setAlasan("");
      setFile(null);
      await loadList();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal mengirim pengajuan izin.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Izin / Sakit"
        subtitle="Kirim permohonan izin atau sakit beserta surat bukti agar dapat diverifikasi Admin Sekolah."
      />

      {/* Form Pengajuan */}
      <Card>
        <h2 className="font-heading mb-4 text-base font-bold text-[#0b2a6b] dark:text-white">
          Formulir Pengajuan Baru
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="jenis"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Kategori *
              </label>
              <select
                id="jenis"
                value={jenis}
                onChange={(e) => setJenis(e.target.value as LeaveType)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
              >
                <option value="izin">Izin</option>
                <option value="sakit">Sakit</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="tglMulai"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tanggal Mulai *
              </label>
              <input
                id="tglMulai"
                type="date"
                required
                value={tanggalMulai}
                onChange={(e) => {
                  setTanggalMulai(e.target.value);
                  if (e.target.value > tanggalSelesai) {
                    setTanggalSelesai(e.target.value);
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label
                htmlFor="tglSelesai"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tanggal Selesai *
              </label>
              <input
                id="tglSelesai"
                type="date"
                required
                min={tanggalMulai}
                value={tanggalSelesai}
                onChange={(e) => setTanggalSelesai(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="alasan"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Alasan Pengajuan *
            </label>
            <textarea
              id="alasan"
              rows={3}
              required
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder="Jelaskan alasan izin atau keterangan sakit secara singkat dan jelas..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Lampiran Bukti Pendukung (PDF / JPG / PNG, maks 5 MB)
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-sm text-slate-600 transition hover:border-[#4f9a1a] hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
              <FileUp className="h-5 w-5 text-[#4f9a1a]" />
              <span>
                {file ? (
                  <>
                    Terpilih: <b>{file.name}</b> (
                    {(file.size / 1024).toFixed(0)} KB)
                  </>
                ) : (
                  "Klik untuk memilih surat dokter / surat izin (PDF atau gambar)"
                )}
              </span>
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3f8214] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? "Mengirim..." : "Kirim Pengajuan"}</span>
            </button>
          </div>
        </form>
      </Card>

      {/* Riwayat Pengajuan Saya */}
      <Card>
        <h2 className="font-heading mb-4 text-base font-bold text-[#0b2a6b] dark:text-white">
          Riwayat Pengajuan Saya
        </h2>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Rentang Tanggal</th>
                  <th className="px-3.5 py-3">Kategori</th>
                  <th className="px-3.5 py-3">Alasan</th>
                  <th className="px-3.5 py-3">Lampiran</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="rounded-tr-lg px-3.5 py-3">Catatan Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {list.length ? (
                  list.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs font-medium">
                        {formatDateID(r.tanggal_mulai)}
                        {r.tanggal_selesai !== r.tanggal_mulai && (
                          <>
                            <br />
                            <span className="text-slate-400">
                              s/d {formatDateID(r.tanggal_selesai)}
                            </span>
                          </>
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge variant="info">
                          {r.jenis_pengajuan === "sakit" ? "Sakit" : "Izin"}
                        </Badge>
                      </td>
                      <td className="max-w-xs px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {r.alasan}
                      </td>
                      <td className="px-3.5 py-3 text-xs">
                        {r.lampiran_url ? (
                          <button
                            type="button"
                            onClick={() => handleOpenAttachment(r.lampiran_url!)}
                            className="inline-flex items-center gap-1 font-semibold text-[#0b2a6b] hover:underline dark:text-blue-300"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>{r.lampiran_nama || "Lihat Lampiran"}</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ) : r.lampiran_nama ? (
                          <span className="text-slate-500">{r.lampiran_nama}</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        <LeaveStatusBadge status={r.status_validasi} />
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {r.catatan_admin || "-"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada riwayat pengajuan izin atau sakit.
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
