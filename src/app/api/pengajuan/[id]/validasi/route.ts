import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { validasiPengajuanSchema } from "@/lib/validators/schemas";
import { enumerateDates } from "@/lib/utils";

/**
 * PATCH /api/pengajuan/[id]/validasi
 * Modul 3.0 & Aturan Bisnis #4:
 * Admin menyetujui/menolak pengajuan izin/sakit.
 * Jika disetujui, sistem otomatis mensinkronkan rentang tanggal ke tabel `presensi`.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = validasiPengajuanSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const { status_validasi, catatan_admin } = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await supabase
      .from("pengajuan_izin")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return apiError(fetchErr.message, 500);
    if (!existing) return apiError("Data pengajuan tidak ditemukan.", 404);

    if (existing.status_validasi !== "pending") {
      return apiError(
        `Pengajuan ini sudah berstatus "${existing.status_validasi}" dan tidak dapat divalidasi ulang.`,
        409
      );
    }

    const { data: updated, error: updateErr } = await supabase
      .from("pengajuan_izin")
      .update({
        status_validasi,
        validated_by: auth.session.sub,
        catatan_admin: catatan_admin || null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr) return apiError(updateErr.message, 500);

    // Aturan Bisnis #4: Sinkronisasi otomatis ke D2_tabel_presensi saat Disetujui
    let syncedDates: string[] = [];
    if (status_validasi === "disetujui") {
      syncedDates = enumerateDates(
        existing.tanggal_mulai,
        existing.tanggal_selesai
      );

      if (syncedDates.length > 0) {
        const rows = syncedDates.map((tgl) => ({
          guru_id: existing.guru_id,
          tanggal: tgl,
          waktu_masuk: null,
          waktu_pulang: null,
          status_kehadiran: existing.jenis_pengajuan, // 'izin' atau 'sakit'
          keterangan: `Disetujui via pengajuan ${existing.jenis_pengajuan}: ${existing.alasan}`,
          is_corrected: false,
        }));

        const { error: syncErr } = await supabase
          .from("presensi")
          .upsert(rows, { onConflict: "guru_id,tanggal" });

        if (syncErr) {
          console.error("[Sync Izin -> Presensi Error]", syncErr.message);
          return apiError(
            `Pengajuan disetujui tetapi sinkronisasi ke presensi gagal: ${syncErr.message}`,
            500
          );
        }
      }
    }

    return apiOk(
      { pengajuan: updated, synced_dates: syncedDates },
      status_validasi === "disetujui"
        ? `Pengajuan disetujui dan otomatis disinkronkan ke presensi (${syncedDates.length} hari).`
        : "Pengajuan izin/sakit telah ditolak dengan catatan."
    );
  } catch (err) {
    return handleApiException(err);
  }
}
