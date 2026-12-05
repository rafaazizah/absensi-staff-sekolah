import { NextRequest } from "next/server";
import { apiError, apiOk, handleApiException } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { generateLaporanData } from "@/lib/services/laporan.service";
import type { UserRole } from "@/types/database";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "kepala_sekolah"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const sp = request.nextUrl.searchParams;
    const periodeParam = sp.get("periode") || "bulanan";
    const periode = (
      ["harian", "bulanan", "semester"].includes(periodeParam)
        ? periodeParam
        : "bulanan"
    ) as "harian" | "bulanan" | "semester";

    const tanggal = sp.get("tanggal") || undefined;
    const bulan = sp.get("bulan") || undefined;
    const semester = sp.get("semester") || undefined;
    const guruId = sp.get("guru_id") || undefined;
    const roleFilter = (sp.get("role") || "all") as UserRole | "all";

    const report = await generateLaporanData({
      periode,
      tanggal,
      bulan,
      semester,
      guruId,
      roleFilter,
    });

    return apiOk(report);
  } catch (err) {
    return handleApiException(err);
  }
}
