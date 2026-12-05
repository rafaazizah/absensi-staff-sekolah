import type { ApiResponse } from "@/types/database";

export class ApiClientError extends Error {
  status: number;
  details?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T; message?: string }> {
  const isFormData = options?.body instanceof FormData;
  const headers: HeadersInit = isFormData
    ? { ...(options?.headers || {}) }
    : {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      };

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });

  const json = (await res.json().catch(() => ({
    success: false,
    error: "Respon server tidak dapat dibaca.",
  }))) as ApiResponse<T>;

  if (!res.ok || !json.success) {
    throw new ApiClientError(
      json.error || `Permintaan gagal (${res.status})`,
      res.status,
      json.details
    );
  }

  return { data: json.data as T, message: json.message };
}
