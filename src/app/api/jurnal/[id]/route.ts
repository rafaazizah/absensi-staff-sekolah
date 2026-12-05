import { NextRequest } from "next/server";
import {
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { updateJurnalSchema } from "@/lib/validators/schemas";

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
    const body = await request.json().catch(() => null);
    const parsed = updateJurnalSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("jurnal_mengajar")
      .select("id, guru_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return apiError(fetchErr.message, 500);
    if (!existing) return apiError("Jurnal tidak ditemukan.", 404);

    if (
      auth.session.role !== "admin" &&
      existing.guru_id !== auth.session.sub
    ) {
      return apiError("Anda tidak berhak mengubah jurnal ini.", 403);
    }

    const { data, error } = await supabase
      .from("jurnal_mengajar")
      .update(parsed.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error) return apiError(error.message, 500);

    return apiOk({ jurnal: data }, "Jurnal berhasil diperbarui.");
  } catch (err) {
    return handleApiException(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(["guru", "staff", "admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("jurnal_mengajar")
      .select("id, guru_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) return apiError(fetchErr.message, 500);
    if (!existing) return apiError("Jurnal tidak ditemukan.", 404);

    if (
      auth.session.role !== "admin" &&
      existing.guru_id !== auth.session.sub
    ) {
      return apiError("Anda tidak berhak menghapus jurnal ini.", 403);
    }

    const { error } = await supabase
      .from("jurnal_mengajar")
      .delete()
      .eq("id", id);

    if (error) return apiError(error.message, 500);

    return apiOk({ deleted: true }, "Jurnal berhasil dihapus.");
  } catch (err) {
    return handleApiException(err);
  }
}
