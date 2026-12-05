import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { SCHOOL_INFO } from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD (zona waktu Asia/Jakarta / WIB)
 */
export function getTodayWIB(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_INFO.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

/**
 * Mengembalikan bulan berjalan dalam format YYYY-MM (WIB)
 */
export function getCurrentMonthWIB(): string {
  return getTodayWIB().slice(0, 7);
}

/**
 * Mengembalikan jam sekarang dalam format HH:MM (WIB)
 */
export function getCurrentTimeWIB(): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SCHOOL_INFO.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return formatter.format(new Date());
}

export function formatTimeShort(timeStr: string | null | undefined): string {
  if (!timeStr) return "-";
  return timeStr.slice(0, 5);
}

export function formatDateID(
  dateStr: string | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!dateStr) return "-";
  const d = new Date(
    dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00+07:00`
  );
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: SCHOOL_INFO.timezone,
    ...options,
  });
}

export function formatDateTimeID(isoStr: string | null | undefined): string {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: SCHOOL_INFO.timezone,
  });
}

/**
 * Menghasilkan daftar tanggal YYYY-MM-DD inklusif dari startDate sampai endDate
 */
export function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return dates;
  }
  const cur = new Date(start);
  while (cur <= end && dates.length < 62) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

/**
 * Menentukan apakah waktu masuk melebihi batas terlambat (default 12:30)
 */
export function isLateTime(
  waktuMasuk: string | null | undefined,
  threshold = SCHOOL_INFO.lateThreshold
): boolean {
  if (!waktuMasuk) return false;
  return waktuMasuk.slice(0, 5) > threshold.slice(0, 5);
}

/**
 * Menghitung rentang tanggal untuk periode laporan (harian, bulanan, semester)
 */
export function getReportDateRange(
  periode: "harian" | "bulanan" | "semester",
  tanggal?: string,
  bulan?: string,
  semester?: string
): { startDate: string; endDate: string; label: string } {
  const today = getTodayWIB();

  if (periode === "harian") {
    const target = tanggal || today;
    return {
      startDate: target,
      endDate: target,
      label: `Harian (${formatDateID(target, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })})`,
    };
  }

  if (periode === "bulanan") {
    const targetMonth = bulan || today.slice(0, 7); // YYYY-MM
    const [yStr, mStr] = targetMonth.split("-");
    const year = Number(yStr) || Number(today.slice(0, 4));
    const month = Number(mStr) || Number(today.slice(5, 7));
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
      "id-ID",
      { month: "long", year: "numeric", timeZone: "UTC" }
    );
    return {
      startDate: `${year}-${String(month).padStart(2, "0")}-01`,
      endDate: `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
      label: `Bulanan (${monthName})`,
    };
  }

  // Semester: format "YYYY-ganjil" (Jul-Des) atau "YYYY-genap" (Jan-Jun)
  const curYear = Number(today.slice(0, 4));
  const curMonth = Number(today.slice(5, 7));
  const defaultSem =
    curMonth >= 7 ? `${curYear}-ganjil` : `${curYear}-genap`;
  const targetSem = semester || defaultSem;
  const [yPart, half] = targetSem.split("-");
  const year = Number(yPart) || curYear;

  if (half === "genap") {
    return {
      startDate: `${year}-01-01`,
      endDate: `${year}-06-30`,
      label: `Semester Genap ${year} (Jan–Jun ${year})`,
    };
  }

  return {
    startDate: `${year}-07-01`,
    endDate: `${year}-12-31`,
    label: `Semester Ganjil ${year} (Jul–Des ${year})`,
  };
}
