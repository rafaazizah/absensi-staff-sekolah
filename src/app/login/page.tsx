"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { useToast } from "@/components/providers/ToastProvider";
import type { PublicUser } from "@/types/database";

const DEMO_ACCOUNTS = [
  {
    label: "Guru",
    desc: "Ahmad Fauzi (Matematika)",
    identifier: "ahmad.fauzi@smartsukses.sch.id",
    password: "guru123",
  },
  {
    label: "Staff",
    desc: "Budi Santoso (Staff TU)",
    identifier: "budi.santoso@smartsukses.sch.id",
    password: "staff123",
  },
  {
    label: "Admin",
    desc: "Admin Sekolah",
    identifier: "admin@smartsukses.sch.id",
    password: "admin123",
  },
  {
    label: "Kepala Sekolah",
    desc: "Ibu Yenny Tundoong",
    identifier: "kepsek@smartsukses.sch.id",
    password: "kepsek123",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dbHealth, setDbHealth] = useState<"checking" | "ok" | "error">(
    "checking"
  );
  const [dbError, setDbError] = useState<string>("");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setDbHealth("ok");
        } else {
          setDbHealth("error");
          setDbError(json.error || "Database belum terhubung.");
        }
      })
      .catch(() => {
        setDbHealth("error");
        setDbError("Tidak dapat menghubungi server API.");
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const { data, message } = await apiFetch<{ user: PublicUser }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ identifier, password }),
        }
      );
      toast(message || "Login berhasil!", "success");
      const target =
        data.user.role === "admin" ? "/admin/verifikasi" : "/dashboard";
      router.push(target);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Gagal masuk ke sistem. Silakan coba lagi.";
      setErrorMsg(msg);
      toast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-[#0b2a6b] via-[#123882] to-[#3f8214] p-4 sm:p-6">
      {/* Subtle geometric background accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#7cb518]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-[#0b2a6b]/40 blur-3xl" />

      <div className="relative z-10 mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl md:grid-cols-12 dark:bg-[#101b36]">
        {/* Left Branding Panel */}
        <div className="flex flex-col justify-between bg-[#0b2a6b] p-8 text-white md:col-span-5">
          <div>
            <div className="inline-block rounded-2xl bg-white p-3 shadow-md">
              <Image
                src="/images/logo-sss.png"
                alt="Logo Smart Sukses School"
                width={200}
                height={200}
                priority
                className="h-24 w-auto object-contain"
              />
            </div>
            <h1 className="font-heading mt-6 text-2xl leading-tight font-bold">
              Sistem Informasi Absensi & Jurnal
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/85">
              Portal terpadu pencatatan kehadiran guru, staf, jurnal mengajar
              harian, pengajuan izin/sakit, dan rekapitulasi resmi SMA Terbuka
              Smart Sukses School.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-blue-200/90">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#7cb518]" />
              <span>Role-Based Access Control (Guru, Staff, Admin, Kepsek)</span>
            </div>
            <div className="flex items-center gap-2">
              {dbHealth === "ok" ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#7cb518]" />
                  <span>Database Supabase Terhubung</span>
                </>
              ) : dbHealth === "error" ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span className="text-amber-200">
                    Supabase belum terkonfigurasi
                  </span>
                </>
              ) : (
                <span className="text-blue-200/70">
                  Memeriksa koneksi database...
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-7 sm:p-9 md:col-span-7">
          <div className="mb-6">
            <h2 className="font-heading text-2xl font-bold text-[#0b2a6b] dark:text-white">
              Masuk ke Portal
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Gunakan Email sekolah atau NIP/NUPTK yang terdaftar.
            </p>
          </div>

          {dbHealth === "error" && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
              <p className="font-semibold">Perhatian Konfigurasi Database:</p>
              <p className="mt-1 leading-relaxed">{dbError}</p>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Email atau NIP / NUPTK
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@smartsukses.sch.id atau 19880000"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 transition outline-none focus:border-[#4f9a1a] focus:ring-2 focus:ring-[#7cb518]/30 dark:border-slate-700 dark:bg-slate-900/70 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password akun"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 transition outline-none focus:border-[#4f9a1a] focus:ring-2 focus:ring-[#7cb518]/30 dark:border-slate-700 dark:bg-slate-900/70 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label="Tampilkan atau sembunyikan password"
                >
                  {showPw ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4f9a1a] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f8214] focus:ring-2 focus:ring-[#7cb518] focus:ring-offset-2 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              <span>{submitting ? "Memverifikasi..." : "Masuk ke Sistem"}</span>
            </button>
          </form>

          {/* Quick-fill Seed Accounts for Testing */}
          <div className="mt-7 border-t border-slate-200 pt-5 dark:border-slate-700/80">
            <p className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Isi cepat akun seed awal (setelah menjalankan{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">
                supabase/seed.sql
              </code>
              ):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => {
                    setIdentifier(acc.identifier);
                    setPassword(acc.password);
                    setErrorMsg(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-left transition hover:border-[#4f9a1a] hover:bg-emerald-50/60 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-[#7cb518]"
                >
                  <p className="text-xs font-bold text-[#0b2a6b] dark:text-white">
                    {acc.label}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {acc.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
