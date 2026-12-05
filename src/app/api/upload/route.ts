import { NextRequest } from "next/server";
import { apiCreated, apiError, apiOk, handleApiException } from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  ALLOWED_UPLOAD_TYPES,
  MAX_UPLOAD_BYTES,
  STORAGE_BUCKET_LAMPIRAN,
} from "@/lib/constants";

/**
 * POST /api/upload
 * Mengunggah lampiran surat izin/sakit (PDF / gambar maks 5MB) ke Supabase Storage.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return apiError("File lampiran wajib disertakan.", 400);
    }

    if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
      return apiError(
        "Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.",
        422
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return apiError("Ukuran file maksimal 5 MB.", 422);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${auth.session.sub}/${Date.now()}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();

    const supabase = getSupabaseAdmin();
    const { error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKET_LAMPIRAN)
      .upload(objectPath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return apiError(
        `Gagal mengunggah ke Supabase Storage (${STORAGE_BUCKET_LAMPIRAN}): ${uploadErr.message}`,
        500
      );
    }

    return apiCreated(
      {
        path: objectPath,
        filename: file.name,
        size: file.size,
        contentType: file.type,
      },
      "Lampiran berhasil diunggah."
    );
  } catch (err) {
    return handleApiException(err);
  }
}

/**
 * GET /api/upload?path=...
 * Menghasilkan signed URL sementara (5 menit) agar lampiran private dapat dilihat secara aman.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth();
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const path = request.nextUrl.searchParams.get("path")?.trim();
    if (!path) return apiError("Parameter path wajib diisi.", 400);

    // Non-admin/kepsek hanya boleh akses lampiran miliknya sendiri
    const isPrivileged =
      auth.session.role === "admin" || auth.session.role === "kepala_sekolah";
    if (!isPrivileged && !path.startsWith(`${auth.session.sub}/`)) {
      return apiError("Anda tidak memiliki izin melihat lampiran ini.", 403);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET_LAMPIRAN)
      .createSignedUrl(path, 300);

    if (error || !data?.signedUrl) {
      return apiError(
        error?.message || "Lampiran tidak ditemukan di Storage.",
        404
      );
    }

    return apiOk({ url: data.signedUrl });
  } catch (err) {
    return handleApiException(err);
  }
}
