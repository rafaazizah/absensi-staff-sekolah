import { apiError, apiOk } from "@/lib/api-response";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return apiError(
      "Supabase environment variables belum dikonfigurasi.",
      503
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from("users_guru")
      .select("id", { count: "exact", head: true });

    if (error) {
      return apiError(
        `Koneksi Supabase gagal: ${error.message}. Pastikan supabase/schema.sql sudah dijalankan.`,
        503
      );
    }

    return apiOk({
      status: "healthy",
      database: "connected",
      users_count: count ?? 0,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Health check gagal.",
      503
    );
  }
}
