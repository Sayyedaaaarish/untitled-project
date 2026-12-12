"use client";

export type ApiError = { error: string; code?: string };

export async function postJson<T>(
  url: string,
  body: unknown,
): Promise<{ data?: T; error?: string; code?: string }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const message =
      (payload as ApiError)?.error ?? "Something went wrong. Please try again.";
    return { error: message, code: (payload as ApiError)?.code };
  }
  return { data: payload as T };
}

export async function getJson<T>(
  url: string,
): Promise<{ data?: T; error?: string; status: number }> {
  const res = await fetch(url, { cache: "no-store" });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    return {
      error: (payload as ApiError)?.error ?? "Could not load this data.",
      status: res.status,
    };
  }
  return { data: payload as T, status: res.status };
}
