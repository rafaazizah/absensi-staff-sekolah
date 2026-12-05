import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { presensiPulangSchema } from "@/lib/validators/schemas";
import { getCurrentTimeWIB } from "@/lib/utils";

/**
 * PATCH /api/presensi/[id]/pulang
 * Aturan Bisnis #1: Absensi pulang memperbarui baris presensi masuk pada tanggal yang sama.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["guru", "staff", "admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = presensiPulangSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const waktuPulang = parsed.data.waktu_pulang || getCurrentTimeWIB();
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("presensi")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return apiError(fetchErr.message, 500);
    if (!existing) return apiError("Data presensi tidak ditemukan.", 404);

    if (
      auth.session.role !== "admin" &&
      existing.guru_id !== auth.session.sub
    ) {
      return apiError(
        "Anda hanya dapat memperbarui presensi milik Anda sendiri.",
        403
      );
    }

    if (existing.waktu_pulang && auth.session.role !== "admin") {
      return apiError(
        "Absen pulang untuk tanggal ini sudah tercatat sebelumnya.",
        409
      );
    }

    const updatePayload: Record<string, unknown> = {
      waktu_pulang: waktuPulang,
    };
    if (parsed.data.keterangan !== undefined) {
      updatePayload.keterangan = parsed.data.keterangan;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("presensi")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr) return apiError(updateErr.message, 500);

    return apiOk(
      { presensi: updated },
      `Absen pulang berhasil dicatat pukul ${waktuPulang.slice(0, 5)} WIB.`
    );
  } catch (err) {
    return handleApiException(err);
  }
}
