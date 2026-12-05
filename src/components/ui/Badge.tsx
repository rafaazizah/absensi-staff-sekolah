import React from "react";
import { cn } from "@/lib/utils";
import type {
  AttendanceStatus,
  LeaveValidationStatus,
  UserRole,
} from "@/types/database";
import {
  ATTENDANCE_LABELS,
  LEAVE_STATUS_LABELS,
  ROLE_LABELS,
} from "@/lib/constants";

type BadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "navy";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  warning:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  info: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70",
  navy: "bg-[#0b2a6b]/10 text-[#0b2a6b] border-[#0b2a6b]/20 dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-800/70",
  neutral:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function AttendanceBadge({
  status,
  isCorrected,
}: {
  status: AttendanceStatus | null | undefined;
  isCorrected?: boolean;
}) {
  if (!status) {
    return <Badge variant="neutral">Belum Absen</Badge>;
  }

  const map: Record<AttendanceStatus, BadgeVariant> = {
    hadir: "success",
    terlambat: "warning",
    izin: "info",
    sakit: "info",
    alpha: "danger",
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge variant={map[status]}>{ATTENDANCE_LABELS[status]}</Badge>
      {isCorrected && (
        <span
          title="Data dikoreksi oleh Admin"
          className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
        >
          Koreksi
        </span>
      )}
    </span>
  );
}

export function LeaveStatusBadge({ status }: { status: LeaveValidationStatus }) {
  const map: Record<LeaveValidationStatus, BadgeVariant> = {
    pending: "warning",
    disetujui: "success",
    ditolak: "danger",
  };
  return <Badge variant={map[status]}>{LEAVE_STATUS_LABELS[status]}</Badge>;
}

export function RoleBadge({ role }: { role: UserRole }) {
  const map: Record<UserRole, BadgeVariant> = {
    guru: "navy",
    staff: "info",
    admin: "success",
    kepala_sekolah: "warning",
  };
  return <Badge variant={map[role]}>{ROLE_LABELS[role]}</Badge>;
}
