"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenText,
  CalendarCheck2,
  ClipboardCheck,
  Clock,
  FileBarChart2,
  FilePenLine,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ScrollText,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useAuthUser } from "@/components/providers/AuthProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch } from "@/lib/api-client";
import { ROLE_LABELS, SCHOOL_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  guru: [
    { href: "/dashboard", label: "Dashboard Saya", icon: LayoutDashboard },
    { href: "/absensi", label: "Isi Absensi", icon: CalendarCheck2 },
    { href: "/jurnal", label: "Jurnal Mengajar", icon: BookOpenText },
    { href: "/izin", label: "Pengajuan Izin/Sakit", icon: FilePenLine },
    { href: "/riwayat", label: "Riwayat Saya", icon: History },
  ],
  staff: [
    { href: "/dashboard", label: "Dashboard Saya", icon: LayoutDashboard },
    { href: "/absensi", label: "Isi Absensi", icon: CalendarCheck2 },
    { href: "/jurnal", label: "Log Aktivitas", icon: BookOpenText },
    { href: "/izin", label: "Pengajuan Izin/Sakit", icon: FilePenLine },
    { href: "/riwayat", label: "Riwayat Saya", icon: History },
  ],
  admin: [
    { href: "/dashboard", label: "Dashboard Sekolah", icon: LayoutDashboard },
    { href: "/admin/verifikasi", label: "Verifikasi Izin", icon: ClipboardCheck },
    { href: "/admin/koreksi", label: "Koreksi Presensi", icon: FileSpreadsheet },
    { href: "/admin/pengguna", label: "Data Guru & Staff", icon: Users },
    { href: "/admin/log", label: "Log Audit Koreksi", icon: ScrollText },
    { href: "/laporan", label: "Laporan Rekap", icon: FileBarChart2 },
  ],
  kepala_sekolah: [
    { href: "/dashboard", label: "Dashboard Eksekutif", icon: LayoutDashboard },
    { href: "/laporan", label: "Laporan & Cetak", icon: FileBarChart2 },
    { href: "/admin/log", label: "Log Audit Koreksi", icon: ScrollText },
  ],
};

function LiveClockWIB() {
  const [nowText, setNowText] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const datePart = now.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: SCHOOL_INFO.timezone,
      });
      const timePart = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: SCHOOL_INFO.timezone,
      });
      setNowText(`${datePart} • ${timePart} WIB`);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!nowText) return null;

  return (
    <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 md:flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
      <Clock className="h-3.5 w-3.5 text-[#4f9a1a] dark:text-[#7cb518]" />
      <span className="tabular-nums">{nowText}</span>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useAuthUser();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = NAV_BY_ROLE[user.role] || NAV_BY_ROLE.guru;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      toast("Berhasil keluar dari sistem.", "info");
      router.push("/login");
      router.refresh();
    } catch {
      toast("Gagal keluar, silakan coba lagi.", "error");
    } finally {
      setLoggingOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0b2a6b] text-white">
      {/* Brand Header */}
      <div className="border-b border-white/10 px-4 pt-5 pb-4">
        <div className="mx-auto overflow-hidden rounded-xl bg-white p-2 shadow-sm">
          <Image
            src="/images/logo-sss.png"
            alt="Logo Smart Sukses School"
            width={180}
            height={180}
            priority
            className="mx-auto h-20 w-auto object-contain"
          />
        </div>
        <div className="mt-3 text-center">
          <p className="font-heading text-xs font-bold tracking-wide text-white">
            SMART SUKSES SCHOOL
          </p>
          <p className="mt-0.5 text-[11px] text-blue-200/85">
            Sistem Absensi & Jurnal
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-wider text-blue-300/70 uppercase">
          Menu {ROLE_LABELS[user.role]}
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-[#4f9a1a] text-white shadow-sm"
                  : "text-blue-100/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-white/15 bg-[#082054] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7cb518] text-sm font-bold text-[#0b2a6b]">
            {user.nama_lengkap.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user.nama_lengkap}
            </p>
            <p className="truncate text-xs text-blue-200/80">
              {ROLE_LABELS[user.role]}
              {user.mata_pelajaran ? ` • ${user.mata_pelajaran}` : ""}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-lime-300 transition hover:bg-white/15 disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? "Keluar..." : "Keluar dari Akun"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--surface-bg)]">
      {/* Desktop Sticky Sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 border-r-4 border-[#7cb518] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r-4 border-[#7cb518] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/90 px-4 backdrop-blur-md lg:px-8 dark:border-slate-800 dark:bg-[#0d162e]/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0b2a6b] dark:text-white">
                {SCHOOL_INFO.name}
              </p>
              <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
                NIP/NUPTK: {user.nip_nuptk} • {user.jabatan || ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LiveClockWIB />
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title={
                theme === "dark"
                  ? "Beralih ke Mode Terang"
                  : "Beralih ke Mode Gelap"
              }
              aria-label="Ganti tema tampilan"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#0b2a6b]" />
              )}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
