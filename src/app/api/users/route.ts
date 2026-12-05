import { NextRequest } from "next/server";
import {
  apiCreated,
  apiError,
  apiOk,
  apiZodError,
  handleApiException,
} from "@/lib/api-response";
import { requireApiAuth } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { createUserSchema } from "@/lib/validators/schemas";
import { hashPassword } from "@/lib/auth/password";

const PUBLIC_USER_COLUMNS =
  "id, nip_nuptk, nama_lengkap, email, role, jabatan, mata_pelajaran, jadwal_mengajar, status_aktif, created_at, updated_at";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin", "kepala_sekolah"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const search = request.nextUrl.searchParams.get("search")?.trim();
    const role = request.nextUrl.searchParams.get("role")?.trim();
    const status = request.nextUrl.searchParams.get("status")?.trim();

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("users_guru")
      .select(PUBLIC_USER_COLUMNS)
      .order("nama_lengkap", { ascending: true });

    if (role && role !== "all") {
      query = query.eq("role", role);
    }
    if (status === "aktif") {
      query = query.eq("status_aktif", true);
    } else if (status === "nonaktif") {
      query = query.eq("status_aktif", false);
    }
    if (search) {
      query = query.or(
        `nama_lengkap.ilike.%${search}%,nip_nuptk.ilike.%${search}%,email.ilike.%${search}%,mata_pelajaran.ilike.%${search}%`
      );
    }

    const { data, error } = await query;
    if (error) return apiError(error.message, 500);

    return apiOk({ users: data || [] });
  } catch (err) {
    return handleApiException(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(["admin"]);
    if (!auth.session) {
      return apiError(auth.errorMessage!, auth.errorStatus!);
    }

    const body = await request.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) return apiZodError(parsed.error);

    const payload = parsed.data;
    const passwordHash = await hashPassword(payload.password);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users_guru")
      .insert({
        nip_nuptk: payload.nip_nuptk,
        nama_lengkap: payload.nama_lengkap,
        email: payload.email.toLowerCase(),
        password_hash: passwordHash,
        role: payload.role,
        jabatan: payload.jabatan || null,
        mata_pelajaran: payload.mata_pelajaran || null,
        jadwal_mengajar: payload.jadwal_mengajar || [],
        status_aktif: payload.status_aktif,
      })
      .select(PUBLIC_USER_COLUMNS)
      .single();

    if (error) {
      if (error.code === "23505") {
        return apiError(
          "NIP/NUPTK atau alamat email sudah terdaftar pada pengguna lain.",
          409
        );
      }
      return apiError(error.message, 500);
    }

    return apiCreated({ user: data }, "Data pengguna baru berhasil ditambahkan.");
  } catch (err) {
    return handleApiException(err);
  }
}
