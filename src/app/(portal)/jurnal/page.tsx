"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpenText, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuthUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import { formatDateID, getCurrentMonthWIB, getTodayWIB } from "@/lib/utils";
import type { JurnalRecord } from "@/types/database";

export default function JurnalPage() {
  const user = useAuthUser();
  const { toast } = useToast();

  const [bulan, setBulan] = useState(getCurrentMonthWIB());
  const [list, setList] = useState<JurnalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JurnalRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [tanggal, setTanggal] = useState(getTodayWIB());
  const [kelas, setKelas] = useState(
    user.role === "staff" ? "Unit Operasional" : "XI IPA 1"
  );
  const [mapel, setMapel] = useState(
    user.mata_pelajaran || user.jabatan || "Umum"
  );
  const [materi, setMateri] = useState("");
  const [catatan, setCatatan] = useState("");

  const loadJurnal = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiFetch<{ jurnal: JurnalRecord[] }>(
        `/api/jurnal?bulan=${bulan}`
      );
      setList(data.jurnal);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat data jurnal.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [bulan, toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadJurnal();
    }, 0);
    return () => clearTimeout(id);
  }, [loadJurnal]);

  const openCreate = () => {
    setEditing(null);
    setTanggal(getTodayWIB());
    setKelas(user.role === "staff" ? "Unit Operasional" : "XI IPA 1");
    setMapel(user.mata_pelajaran || user.jabatan || "Umum");
    setMateri("");
    setCatatan("");
    setModalOpen(true);
  };

  const openEdit = (row: JurnalRecord) => {
    setEditing(row);
    setTanggal(row.tanggal);
    setKelas(row.kelas);
    setMapel(row.mata_pelajaran);
    setMateri(row.materi_pembelajaran);
    setCatatan(row.catatan_kelas || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/jurnal/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            kelas,
            mata_pelajaran: mapel,
            materi_pembelajaran: materi,
            catatan_kelas: catatan || null,
          }),
        });
        toast("Jurnal berhasil diperbarui.", "success");
      } else {
        await apiFetch("/api/jurnal", {
          method: "POST",
          body: JSON.stringify({
            tanggal,
            kelas,
            mata_pelajaran: mapel,
            materi_pembelajaran: materi,
            catatan_kelas: catatan || null,
          }),
        });
        toast("Jurnal baru berhasil ditambahkan.", "success");
      }
      setModalOpen(false);
      await loadJurnal();
    } catch (err) {
      toast(
        err instanceof ApiClientError ? err.message : "Gagal menyimpan jurnal.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus catatan jurnal ini?")) return;
    try {
      await apiFetch(`/api/jurnal/${id}`, { method: "DELETE" });
      toast("Jurnal dihapus.", "info");
      await loadJurnal();
    } catch (err) {
      toast(
        err instanceof ApiClientError ? err.message : "Gagal menghapus jurnal.",
        "error"
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          user.role === "staff"
            ? "Log Aktivitas Harian"
            : "Jurnal Mengajar Harian"
        }
        subtitle="Catat materi pembelajaran, kelas, atau progres pekerjaan harian Anda."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3f8214]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jurnal</span>
          </button>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpenText className="h-5 w-5 text-[#0b2a6b] dark:text-blue-300" />
            <h2 className="font-heading text-base font-bold text-[#0b2a6b] dark:text-white">
              Daftar Jurnal ({list.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="bulanFilter"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Bulan:
            </label>
            <input
              id="bulanFilter"
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">
                    {user.role === "staff" ? "Unit" : "Kelas"}
                  </th>
                  <th className="px-3.5 py-3">
                    {user.role === "staff" ? "Divisi" : "Mapel"}
                  </th>
                  <th className="px-3.5 py-3">Materi / Aktivitas</th>
                  <th className="px-3.5 py-3">Catatan</th>
                  <th className="rounded-tr-lg px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {list.length ? (
                  list.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3 whitespace-nowrap font-medium">
                        {formatDateID(row.tanggal)}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-[#0b2a6b] dark:text-blue-300">
                        {row.kelas}
                      </td>
                      <td className="px-3.5 py-3">{row.mata_pelajaran}</td>
                      <td className="max-w-sm px-3.5 py-3 text-slate-700 dark:text-slate-200">
                        {row.materi_pembelajaran}
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {row.catatan_kelas || "-"}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title="Ubah jurnal"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            title="Hapus jurnal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Belum ada jurnal pada bulan ini. Klik &ldquo;Tambah
                      Jurnal&rdquo; untuk mencatat kegiatan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Ubah Jurnal" : "Tambah Jurnal Baru"}
        subtitle="Jurnal akan otomatis tertaut dengan rekaman presensi pada tanggal yang sama jika tersedia."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="mb-1 block text-xs font-semibold">Tanggal *</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {user.role === "staff" ? "Unit / Lokasi" : "Kelas"} *
              </label>
              <input
                type="text"
                required
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {user.role === "staff" ? "Divisi" : "Mata Pelajaran"} *
              </label>
              <input
                type="text"
                required
                value={mapel}
                onChange={(e) => setMapel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Materi Pembelajaran / Aktivitas *
            </label>
            <textarea
              rows={3}
              required
              value={materi}
              onChange={(e) => setMateri(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Catatan Kelas / Keterangan
            </label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#4f9a1a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3f8214] disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
