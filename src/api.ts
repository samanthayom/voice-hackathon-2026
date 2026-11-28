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

/** Thrown when the server says this suspect has already been called. */
export class AlreadyCalled extends Error {}

/** Starts the one call with this suspect; the server records it once the token is minted. */
export async function getToken(suspectId: string) {
  const res = await fetch("/api/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ suspectId }),
  });
  const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
  if (res.status === 409) throw new AlreadyCalled(data.error ?? "Already called");
  if (!res.ok || !data.token) throw new Error(data.error ?? `/api/token failed (${res.status})`);
  return data.token;
}

export const getCalls = () =>
  fetch("/api/calls")
    .then((r) => r.json() as Promise<{ called?: string[] }>)
    .then((d) => d.called ?? []);

export const resetCalls = () => post<{ ok: boolean }>("/api/reset", {});

export const tts = (text: string, voiceId: string) =>
  post<{ audioContent: string }>("/api/tts", { text, voiceId });

export const judge = (input: { wavBase64: string } | { text: string }) =>
  post<Verdict>("/api/judge", input);
