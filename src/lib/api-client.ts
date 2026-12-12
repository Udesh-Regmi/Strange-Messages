/**
 * Shared client for the `{ success, message }` API contract used by ~90% of
 * route handlers. Replaces the per-page `fetch(...)` + `res.json().catch()`
 * copy-paste and the axios islands (dashboard, auth forms, MessageCard).
 *
 * Usage:
 *   const res = await apiPost<{ questionId: string }>("/api/anon-questions", { text });
 *   if (!res.ok) toast({ title: res.message, variant: "destructive" });
 */
export type ApiResult<T = unknown> =
  | { ok: true; status: number; data: T & { success: true; message?: string } }
  | { ok: false; status: number; message: string; data: unknown };

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    return { ok: false, status: 0, message: "Network error. Please check your connection and try again.", data: null };
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "message" in data && typeof (data as { message?: unknown }).message === "string"
        ? (data as { message: string }).message
        : res.status === 429
          ? "You are doing that too quickly. Please wait a moment."
          : "Something went wrong. Please try again.";
    return { ok: false, status: res.status, message, data };
  }
  return { ok: true, status: res.status, data: (data ?? {}) as T & { success: true } };
}

export function apiGet<T = unknown>(path: string): Promise<ApiResult<T>> {
  return request<T>(path);
}

export function apiPost<T = unknown>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<T = unknown>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiDelete<T = unknown>(path: string): Promise<ApiResult<T>> {
  return request<T>(path, { method: "DELETE" });
}
