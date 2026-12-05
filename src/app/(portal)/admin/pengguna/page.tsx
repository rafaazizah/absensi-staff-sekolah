"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2, UserCheck, UserX } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/StatCard";
import { Modal } from "@/components/ui/Modal";
import type { PublicUser, ScheduleSlot, UserRole } from "@/types/database";

export default function AdminPenggunaPage() {
  const { toast } = useToast();

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PublicUser | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [nip, setNip] = useState("");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("guru");
  const [jabatan, setJabatan] = useState("Guru Mata Pelajaran");
  const [mapel, setMapel] = useState("");
  const [statusAktif, setStatusAktif] = useState(true);
  const [jadwal, setJadwal] = useState<ScheduleSlot[]>([]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== "all") qs.set("role", roleFilter);
      if (search.trim()) qs.set("search", search.trim());
      const { data } = await apiFetch<{ users: PublicUser[] }>(
        `/api/users?${qs.toString()}`
      );
      setUsers(data.users);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Gagal memuat daftar pengguna.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, toast]);

  useEffect(() => {
    const t = setTimeout(() => loadUsers(), 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const openCreate = () => {
    setEditing(null);
    setNip("");
    setNama("");
    setEmail("");
    setPassword("guru123");
    setRole("guru");
    setJabatan("Guru Mata Pelajaran");
    setMapel("");
    setStatusAktif(true);
    setJadwal([{ hari: "Senin", jam: "12:30-14:30", kelas: "XI IPA 1" }]);
    setModalOpen(true);
  };

  const openEdit = (u: PublicUser) => {
    setEditing(u);
    setNip(u.nip_nuptk);
    setNama(u.nama_lengkap);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setJabatan(u.jabatan || "");
    setMapel(u.mata_pelajaran || "");
    setStatusAktif(u.status_aktif);
    setJadwal(Array.isArray(u.jadwal_mengajar) ? u.jadwal_mengajar : []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanJadwal = jadwal.filter(
        (j) => j.hari.trim() && j.jam.trim()
      );
      if (editing) {
        const payload: Record<string, unknown> = {
          nip_nuptk: nip.trim(),
          nama_lengkap: nama.trim(),
          email: email.trim(),
          role,
          jabatan: jabatan.trim() || null,
          mata_pelajaran: mapel.trim() || null,
          status_aktif: statusAktif,
          jadwal_mengajar: cleanJadwal,
        };
        if (password.trim()) payload.password = password.trim();

        await apiFetch(`/api/users/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast("Data pengguna berhasil diperbarui.", "success");
      } else {
        await apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify({
            nip_nuptk: nip.trim(),
            nama_lengkap: nama.trim(),
            email: email.trim(),
            password: password.trim(),
            role,
            jabatan: jabatan.trim() || null,
            mata_pelajaran: mapel.trim() || null,
            status_aktif: statusAktif,
            jadwal_mengajar: cleanJadwal,
          }),
        });
        toast("Pengguna baru berhasil ditambahkan.", "success");
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      toast(
        err instanceof ApiClientError
          ? err.message
          : "Gagal menyimpan data pengguna.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOrDeactivate = async (u: PublicUser) => {
    if (
      !confirm(
        `Hapus atau nonaktifkan akun "${u.nama_lengkap}"? Jika memiliki riwayat presensi, akun akan dinonaktifkan secara aman.`
      )
    )
      return;
    try {
      const { message } = await apiFetch(`/api/users/${u.id}`, {
        method: "DELETE",
      });
      toast(message || "Akun berhasil diperbarui.", "info");
      await loadUsers();
    } catch (err) {
      toast(
        err instanceof ApiClientError ? err.message : "Gagal menghapus akun.",
        "error"
      );
    }
  };

  const handleToggleActive = async (u: PublicUser) => {
    try {
      await apiFetch(`/api/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status_aktif: !u.status_aktif }),
      });
      toast(
        `Akun ${u.nama_lengkap} kini ${!u.status_aktif ? "Aktif" : "Non-Aktif"}.`,
        "success"
      );
      await loadUsers();
    } catch (err) {
      toast(
        err instanceof ApiClientError ? err.message : "Gagal mengubah status.",
        "error"
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Data Guru, Staff & Pengguna"
        subtitle="Master data akun (D1: users_guru), peran akses, mata pelajaran/divisi, dan jadwal mengajar."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4f9a1a] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3f8214]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Pengguna</span>
          </button>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP/NUPTK, email, atau mapel..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm outline-none focus:border-[#4f9a1a] dark:border-slate-700 dark:bg-slate-900/70"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
          >
            <option value="all">Semua Peran</option>
            <option value="guru">Guru</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin Sekolah</option>
            <option value="kepala_sekolah">Kepala Sekolah</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#0b2a6b] text-xs font-semibold text-white">
                  <th className="rounded-tl-lg px-3.5 py-3">Nama & Email</th>
                  <th className="px-3.5 py-3">NIP / NUPTK</th>
                  <th className="px-3.5 py-3">Peran</th>
                  <th className="px-3.5 py-3">Mapel / Divisi</th>
                  <th className="px-3.5 py-3">Status</th>
                  <th className="rounded-tr-lg px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                {users.length ? (
                  users.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3.5 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {u.nama_lengkap}
                        </p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs">
                        {u.nip_nuptk}
                      </td>
                      <td className="px-3.5 py-3">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-3.5 py-3 text-xs">
                        <p className="font-medium text-slate-700 dark:text-slate-200">
                          {u.mata_pelajaran || "-"}
                        </p>
                        <p className="text-slate-400">{u.jabatan || ""}</p>
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge variant={u.status_aktif ? "success" : "danger"}>
                          {u.status_aktif ? "Aktif" : "Non-Aktif"}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title="Ubah data"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title={
                              u.status_aktif
                                ? "Nonaktifkan akun"
                                : "Aktifkan kembali"
                            }
                          >
                            {u.status_aktif ? (
                              <UserX className="h-3.5 w-3.5 text-amber-600" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrDeactivate(u)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-800/70 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            title="Hapus akun"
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
                      Tidak ditemukan pengguna yang cocok.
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
        title={editing ? "Ubah Data Pengguna" : "Tambah Pengguna Baru"}
        subtitle="Kelola profil guru, staf, admin, maupun kepala sekolah beserta jadwal tugas."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                NIP / NUPTK *
              </label>
              <input
                type="text"
                required
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Email Login *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Password {editing ? "(kosongkan jika tetap)" : "*"}
              </label>
              <input
                type="password"
                required={!editing}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editing ? "••••••••" : "Minimal 6 karakter"}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Peran *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              >
                <option value="guru">Guru</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin Sekolah</option>
                <option value="kepala_sekolah">Kepala Sekolah</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Jabatan</label>
              <input
                type="text"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Guru Mapel / Staff TU"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Mapel / Divisi
              </label>
              <input
                type="text"
                value={mapel}
                onChange={(e) => setMapel(e.target.value)}
                placeholder="Matematika / Tata Usaha"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          {/* Schedule Builder */}
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Jadwal Mengajar / Tugas
              </span>
              <button
                type="button"
                onClick={() =>
                  setJadwal((prev) => [
                    ...prev,
                    { hari: "Senin", jam: "12:30-14:30", kelas: "" },
                  ])
                }
                className="text-xs font-semibold text-[#4f9a1a] hover:underline"
              >
                + Tambah Slot
              </button>
            </div>
            <div className="space-y-2">
              {jadwal.map((slot, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={slot.hari}
                    onChange={(e) =>
                      setJadwal((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, hari: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Hari"
                    className="col-span-3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                  />
                  <input
                    type="text"
                    value={slot.jam}
                    onChange={(e) =>
                      setJadwal((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, jam: e.target.value } : s
                        )
                      )
                    }
                    placeholder="12:30-14:30"
                    className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                  />
                  <input
                    type="text"
                    value={slot.kelas || ""}
                    onChange={(e) =>
                      setJadwal((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, kelas: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Kelas/Unit"
                    className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900/70"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setJadwal((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-1 flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Hapus slot"
                  >
                    ×
                  </button>
                </div>
              ))}
              {jadwal.length === 0 && (
                <p className="text-xs text-slate-400">
                  Belum ada jadwal ditambahkan.
                </p>
              )}
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={statusAktif}
              onChange={(e) => setStatusAktif(e.target.checked)}
              className="h-4 w-4 rounded accent-[#4f9a1a]"
            />
            <span>Status Akun Aktif (dapat login ke sistem)</span>
          </label>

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
              {submitting ? "Menyimpan..." : "Simpan Data"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
