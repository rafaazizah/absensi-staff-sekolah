import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { koreksiPresensiSchema } from "@/lib/validators/schemas";

/**
 * POST /api/koreksi
 * Modul 4.0 & Aturan Bisnis #3:
 * Admin melakukan koreksi data presensi (baik mengubah baris yang ada atau menambahkan
 * presensi yang terlewat) dan WAJIB mencatat riwayat perubahan ke D5 `log_koreksi`.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const body = await request.json().catch(() => null);
    const parsed = koreksiPresensiSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const supabase = getSupabaseAdmin();

    const waktuMasuk =
      payload.waktu_masuk && payload.waktu_masuk.trim().length > 0
        ? payload.waktu_masuk
        : null;
    const waktuPulang =
      payload.waktu_pulang && payload.waktu_pulang.trim().length > 0
        ? payload.waktu_pulang
        : null;

    let existingPresensi: Record<string, unknown> | null = null;

    if (payload.presensi_id) {
      const { data, error } = await supabase
        .from("presensi")
        .select("*")
        .eq("id", payload.presensi_id)
        .maybeSingle();

      if (error) return apiError(error.message, 500);
      if (!data) return apiError("Data presensi tidak ditemukan.", 404);
      existingPresensi = data;
    } else if (payload.guru_id && payload.tanggal) {
      const { data, error } = await supabase
        .from("presensi")
        .select("*")
        .eq("guru_id", payload.guru_id)
        .eq("tanggal", payload.tanggal)
        .maybeSingle();

      if (error) return apiError(error.message, 500);
      existingPresensi = data;
    } else {
      return apiError(
        "Harap sertakan presensi_id atau kombinasi guru_id dan tanggal.",
        422
      );
    }

    let savedPresensi: Record<string, unknown>;
    let dataSebelumnya: Record<string, unknown>;

    if (existingPresensi) {
      dataSebelumnya = {
        status_kehadiran: existingPresensi.status_kehadiran,
        waktu_masuk: existingPresensi.waktu_masuk,
        waktu_pulang: existingPresensi.waktu_pulang,
        keterangan: existingPresensi.keterangan,
      };

      const { data: updated, error: updateErr } = await supabase
        .from("presensi")
        .update({
          status_kehadiran: payload.status_kehadiran,
          waktu_masuk: waktuMasuk,
          waktu_pulang: waktuPulang,
          keterangan:
            payload.keterangan !== undefined
              ? payload.keterangan
              : existingPresensi.keterangan,
          is_corrected: true,
        })
        .eq("id", existingPresensi.id as string)
        .select("*")
        .single();

      if (updateErr) return apiError(updateErr.message, 500);
      savedPresensi = updated;
    } else {
      dataSebelumnya = {
        status_kehadiran: "belum_tercatat",
        waktu_masuk: null,
        waktu_pulang: null,
        keterangan: null,
      };

      const { data: inserted, error: insertErr } = await supabase
        .from("presensi")
        .insert({
          guru_id: payload.guru_id,
          tanggal: payload.tanggal,
          status_kehadiran: payload.status_kehadiran,
          waktu_masuk: waktuMasuk,
          waktu_pulang: waktuPulang,
          keterangan: payload.keterangan || `Entri koreksi: ${payload.alasan_koreksi}`,
          is_corrected: true,
        })
        .select("*")
        .single();

      if (insertErr) return apiError(insertErr.message, 500);
      savedPresensi = inserted;
    }

    const dataSesudahnya = {
      status_kehadiran: savedPresensi.status_kehadiran,
      waktu_masuk: savedPresensi.waktu_masuk,
      waktu_pulang: savedPresensi.waktu_pulang,
      keterangan: savedPresensi.keterangan,
    };

    // Aturan Bisnis #3: Wajib catat jejak audit ke D5 `log_koreksi`
    const { data: logEntry, error: logErr } = await supabase
      .from("log_koreksi")
      .insert({
        presensi_id: savedPresensi.id as string,
        admin_id: auth.session.sub,
        data_sebelumnya: dataSebelumnya,
        data_sesudahnya: dataSesudahnya,
        alasan_koreksi: payload.alasan_koreksi,
      })
      .select("*")
      .single();

    if (logErr) {
      return apiError(
        `Presensi diperbarui tetapi gagal menulis audit log: ${logErr.message}`,
        500
      );
    }

    return apiOk(
      { presensi: savedPresensi, log: logEntry },
      "Presensi berhasil dikoreksi dan jejak audit telah tercatat di Log Koreksi."
    );
  } catch (err) {
    return handleApiException(err);
  }
}
