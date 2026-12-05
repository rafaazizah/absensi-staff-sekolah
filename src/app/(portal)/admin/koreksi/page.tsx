"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FilePenLine, Plus, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { AttendanceBadge } from "@/components/ui/Badge";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import {
  formatDateID,
  formatTimeShort,
  getCurrentMonthWIB,
  getTodayWIB,
} from "@/lib/utils";
import type {
  AttendanceStatus,
  PresensiRecord,
  PublicUser,
} from "@/types/database";

export default function AdminKoreksiPage() {
  const { toast } = useToast();

  const [bulan, setBulan] = useState(getCurrentMonthWIB());
  const [guruFilter, setGuruFilter] = useState("");
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [list, setList] = useState<PresensiRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state (either correcting existing presensi OR adding missing record)
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PresensiRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formGuruId, setFormGuruId] = useState("");
  const [formTanggal, setFormTanggal] = useState(getTodayWIB());
  const [formStatus, setFormStatus] = useState<AttendanceStatus>("hadir");
  const [formMasuk, setFormMasuk] = useState("12:15");
  const [formPulang, setFormPulang] = useState("16:00");
  const [formKeterangan, setFormKeterangan] = useState("");
  const [formAlasan, setFormAlasan] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      const { data } = await apiFetch<{ users: PublicUser[] }>(
        "/api/users?status=aktif"
      );
      setUsers(
        data.users.filter((u) => u.role === "guru" || u.role === "staff")
      );
    } catch {
      // Abaikan jika gagal
    }
  }, []);

  const loadPresensi = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ bulan, limit: "150" });
      if (guruFilter) qs.set("guru_id", guruFilter);
      const { data } = await apiFetch<{ presensi: PresensiRecord[] }>(
        `/api/presensi?${qs.toString()}`
      );
      setList(data.presensi);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat data presensi.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [bulan, guruFilter, toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => clearTimeout(id);
  }, [loadUsers]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadPresensi();
    }, 0);
    return () => clearTimeout(id);
  }, [loadPresensi]);

  const openEdit = (p: PresensiRecord) => {
    setEditing(p);
    setFormGuruId(p.guru_id);
    setFormTanggal(p.tanggal);
    setFormStatus(p.status_kehadiran);
    setFormMasuk(p.waktu_masuk ? p.waktu_masuk.slice(0, 5) : "");
    setFormPulang(p.waktu_pulang ? p.waktu_pulang.slice(0, 5) : "");
    setFormKeterangan(p.keterangan || "");
    setFormAlasan("");
    setModalOpen(true);
  };

  const openCreateMissing = () => {
    setEditing(null);
    setFormGuruId(users[0]?.id || "");
    setFormTanggal(getTodayWIB());
    setFormStatus("hadir");
    setFormMasuk("12:15");
    setFormPulang("16:00");
    setFormKeterangan("");
    setFormAlasan("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formAlasan.trim().length < 5) {
      toast("Alasan koreksi wajib diisi minimal 5 karakter.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = editing
        ? {
            presensi_id: editing.id,
            status_kehadiran: formStatus,
            waktu_masuk: formMasuk || null,
            waktu_pulang: formPulang || null,
            keterangan: formKeterangan || null,
            alasan_koreksi: formAlasan.trim(),
          }
        : {
            guru_id: formGuruId,
            tanggal: formTanggal,
            status_kehadiran: formStatus,
            waktu_masuk: formMasuk || null,
            waktu_pulang: formPulang || null,
            keterangan: formKeterangan || null,
            alasan_koreksi: formAlasan.trim(),
          };

      const { message } = await apiFetch("/api/koreksi", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast(message || "Presensi dikoreksi & dicatat di Log Audit.", "success");
      setModalOpen(false);
      await loadPresensi();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal menyimpan koreksi presensi.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Koreksi & Verifikasi Presensi"
        subtitle="Perbarui data presensi yang keliru atau catat presensi yang terlewat. Setiap perubahan wajib disertai alasan dan otomatis tercatat di Log Audit."
        actions={
          <button
            type="button"
            onClick={openCreateMissing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3f8214]"
          >
            <Plus className="h-4 w-4" />
            <span>Entri Koreksi Manual</span>
          </button>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div>
            <label
              htmlFor="koreksiBulan"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Periode Bulan
            </label>
            <input
              id="koreksiBulan"
              type="month"
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>
          <div className="min-w-[220px] flex-1 sm:max-w-xs">
            <label
              htmlFor="koreksiGuru"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Filter Guru / Staff
            </label>
            <select
              id="koreksiGuru"
              value={guruFilter}
              onChange={(e) => setGuruFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            >
              <option value="">Semua Guru & Staff</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama_lengkap}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Pegawai</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="px-3.5 py-3">Masuk</th>
                  <th className="px-3.5 py-3">Pulang</th>
                  <th className="rounded-tr-lg px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {list.length ? (
                  list.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3 whitespace-nowrap font-medium">
                        {formatDateID(p.tanggal)}
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {p.guru?.nama_lengkap || "-"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {p.guru?.mata_pelajaran || p.guru?.jabatan || "-"}
                        </p>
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
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2a6b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#16408f]"
                        >
                          <FilePenLine className="h-3.5 w-3.5" />
                          <span>Koreksi</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-400"
                    >
                      Tidak ada data presensi pada periode ini.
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
        title={editing ? "Koreksi Data Presensi" : "Entri Presensi Terlewat"}
        subtitle="Aturan Bisnis #3: Perubahan ini akan terekam permanen di D5 Log Koreksi."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {editing ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
              <p className="font-bold text-[#0b2a6b] dark:text-white">
                {editing.guru?.nama_lengkap} • {formatDateID(editing.tanggal)}
              </p>
              <p className="mt-1 text-slate-500">
                Status sebelumnya: <b>{editing.status_kehadiran}</b> (Masuk:{" "}
                {formatTimeShort(editing.waktu_masuk)}, Pulang:{" "}
                {formatTimeShort(editing.waktu_pulang)})
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Pegawai *
                </label>
                <select
                  required
                  value={formGuruId}
                  onChange={(e) => setFormGuruId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
                >
                  <option value="">Pilih Pegawai</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nama_lengkap}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tanggal *
                </label>
                <input
                  type="date"
                  required
                  value={formTanggal}
                  onChange={(e) => setFormTanggal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Status Kehadiran Baru *
            </label>
            <select
              value={formStatus}
              onChange={(e) =>
                setFormStatus(e.target.value as AttendanceStatus)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
            >
              <option value="hadir">Hadir (Tepat Waktu)</option>
              <option value="terlambat">Terlambat</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="alpha">Alpa</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Jam Masuk (opsional)
              </label>
              <input
                type="time"
                value={formMasuk}
                onChange={(e) => setFormMasuk(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Jam Pulang (opsional)
              </label>
              <input
                type="time"
                value={formPulang}
                onChange={(e) => setFormPulang(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Alasan Koreksi (Wajib untuk Jejak Audit) *
            </label>
            <textarea
              rows={3}
              required
              value={formAlasan}
              onChange={(e) => setFormAlasan(e.target.value)}
              placeholder="Contoh: Guru lupa absen pulang karena rapat darurat / Kendala jaringan saat presensi..."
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4f9a1a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3f8214] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{submitting ? "Menyimpan..." : "Simpan Koreksi"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
