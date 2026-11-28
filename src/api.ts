import type { Verdict } from "./types";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `${path} failed (${res.status})`);
  return data as T;
}

export const getToken = () => post<{ token: string }>("/api/token", {});

export const tts = (text: string, voiceId: string) =>
  post<{ audioContent: string }>("/api/tts", { text, voiceId });

export const judge = (input: { wavBase64: string } | { text: string }) =>
  post<Verdict>("/api/judge", input);
