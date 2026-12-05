import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

let cachedServerClient: SupabaseClient | null = null;

/**
 * Supabase Server Client menggunakan SUPABASE_SERVICE_ROLE_KEY.
 * Hanya digunakan di server (Route Handlers & Server Components).
 * Semua validasi otorisasi (RBAC) dilakukan di lapisan API Route.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (cachedServerClient) return cachedServerClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new SupabaseConfigError(
      "Konfigurasi Supabase belum lengkap. Pastikan NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY telah diatur pada .env.local atau Environment Variables Vercel."
    );
  }

  cachedServerClient = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return cachedServerClient;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}
