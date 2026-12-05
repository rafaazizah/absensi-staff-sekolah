import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import type { PublicUser } from "@/types/database";

async function PortalSessionGate({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  let userProfile: PublicUser = {
    id: session.sub,
    nip_nuptk: session.nip_nuptk,
    nama_lengkap: session.nama_lengkap,
    email: session.email,
    role: session.role,
    jabatan: null,
    mata_pelajaran: null,
    jadwal_mengajar: [],
    status_aktif: true,
    created_at: "",
    updated_at: "",
  };

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from("users_guru")
        .select(
          "id, nip_nuptk, nama_lengkap, email, role, jabatan, mata_pelajaran, jadwal_mengajar, status_aktif, created_at, updated_at"
        )
        .eq("id", session.sub)
        .maybeSingle<PublicUser>();

      if (data) {
        if (!data.status_aktif) {
          redirect("/login?inactive=1");
        }
        userProfile = data;
      }
    } catch {
      // Gunakan data dari JWT jika Supabase sementara tidak terjangkau
    }
  }

  return (
    <AuthProvider user={userProfile}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface-bg)]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0b2a6b]/20 border-t-[#4f9a1a]" />
            <p className="text-sm font-medium text-slate-500">
              Memuat portal Smart Sukses School...
            </p>
          </div>
        </div>
      }
    >
      <PortalSessionGate>{children}</PortalSessionGate>
    </Suspense>
  );
}
