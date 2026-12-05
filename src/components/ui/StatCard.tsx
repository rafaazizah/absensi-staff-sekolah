import React from "react";
import { cn } from "@/lib/utils";

type AccentColor = "navy" | "green" | "amber" | "sky" | "rose" | "slate";

const ACCENT_MAP: Record<AccentColor, { border: string; iconBg: string }> = {
  navy: {
    border: "border-l-[#0b2a6b] dark:border-l-blue-400",
    iconBg: "bg-[#0b2a6b]/10 text-[#0b2a6b] dark:bg-blue-500/20 dark:text-blue-300",
  },
  green: {
    border: "border-l-[#4f9a1a] dark:border-l-[#7cb518]",
    iconBg: "bg-emerald-50 text-[#4f9a1a] dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  amber: {
    border: "border-l-amber-500",
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
  },
  sky: {
    border: "border-l-sky-500",
    iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300",
  },
  rose: {
    border: "border-l-rose-500",
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300",
  },
  slate: {
    border: "border-l-slate-400",
    iconBg: "bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "navy",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: AccentColor;
}) {
  const styles = ACCENT_MAP[accent];
  return (
    <div
      className={cn(
        "print-card rounded-xl border border-slate-200/90 border-l-4 bg-white p-4 shadow-xs transition hover:shadow-sm dark:border-slate-700/80 dark:bg-[#101b36]",
        styles.border
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="font-heading mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-400">
              {hint}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn("rounded-lg p-2", styles.iconBg)}>{icon}</div>
        )}
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[#0b2a6b] dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="no-print flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "print-card rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-700/80 dark:bg-[#101b36]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
        />
      ))}
    </div>
  );
}
