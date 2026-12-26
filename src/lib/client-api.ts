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

export type AiStreamEvent =
  | { type: "stage"; id: string; label: string; status: "running" | "done" }
  | { type: "result"; data: unknown }
  | { type: "error"; message: string; code?: string };

/**
 * Posts to an AI endpoint that streams newline-delimited JSON, so the caller
 * can react to each stage as the server reaches it.
 *
 * If the server answers with a normal JSON error instead (validation, plan
 * limit), that error is returned the same way `postJson` would return it.
 */
export async function postAiStream<T>(
  url: string,
  body: unknown,
  onEvent: (event: AiStreamEvent) => void,
  signal?: AbortSignal,
): Promise<{ data?: T; error?: string; code?: string }> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (isAbort(error)) return { error: "Generation cancelled.", code: "AI_CANCELLED" };
    return { error: "Could not reach the server. Check your connection and try again." };
  }

  const contentType = res.headers.get("content-type") ?? "";

  if (!contentType.includes("application/x-ndjson")) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (!res.ok) {
      return {
        error:
          (payload as ApiError)?.error ?? "Something went wrong. Please try again.",
        code: (payload as ApiError)?.code,
      };
    }
    return { data: payload as T };
  }

  const reader = res.body?.getReader();
  if (!reader) {
    return { error: "The connection closed before the result arrived. Please try again." };
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let data: T | undefined;
  let error: string | undefined;
  let code: string | undefined;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: AiStreamEvent;
    try {
      event = JSON.parse(trimmed) as AiStreamEvent;
    } catch {
      return;
    }
    onEvent(event);
    if (event.type === "result") data = event.data as T;
    if (event.type === "error") {
      error = event.message;
      code = event.code;
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) handleLine(line);
    }
    buffer += decoder.decode();
    if (buffer) handleLine(buffer);
  } catch (error) {
    if (isAbort(error)) return { error: "Generation cancelled.", code: "AI_CANCELLED" };
    return {
      error: "The connection dropped while the AI was working. Please try again.",
    };
  }

  if (error) return { error, code };
  if (data === undefined) {
    return { error: "The AI did not return a result. Please try again." };
  }
  return { data };
}

/** True when a fetch was stopped by an AbortController rather than failing. */
function isAbort(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "AbortError"
  );
}
