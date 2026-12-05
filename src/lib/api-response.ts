import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import type { ZodError } from "zod";
import { SupabaseConfigError } from "./supabase/server";

export function apiOk<T>(data: T, message?: string, status = 200) {
  return NextResponse.json(
    { success: true, data, ...(message ? { message } : {}) },
    { status }
  );
}

export function apiCreated<T>(data: T, message = "Data berhasil disimpan.") {
  return apiOk(data, message, 201);
}

export function apiError(
  error: string,
  status = 400,
  details?: Record<string, string[]>
) {
  return NextResponse.json(
    { success: false, error, ...(details ? { details } : {}) },
    { status }
  );
}

export function apiZodError(err: ZodError) {
  const details: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "body";
    if (!details[key]) details[key] = [];
    details[key].push(issue.message);
  }
  const firstMessage = err.issues[0]?.message || "Data yang dikirim tidak valid.";
  return apiError(firstMessage, 422, details);
}

export function handleApiException(err: unknown) {
  unstable_rethrow(err);
  if (err instanceof SupabaseConfigError) {
    return apiError(err.message, 503);
  }
  if (err instanceof Error) {
    console.error("[API Error]", err.message);
    return apiError(err.message, 500);
  }
  console.error("[API Unknown Error]", err);
  return apiError("Terjadi kesalahan internal pada server.", 500);
}
