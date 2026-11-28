// Client helpers for the inspector's voice (ElevenLabs). Pre-rendered clips first, live TTS only for the verdict.
import { playClip, sleep } from "./audio";
import type { JudgeResult } from "./inspector";

const clipUrl = (key: string) => `/audio/inspector/${key}.mp3`;
/** Reading-time stand-in when a clip can't play, so captions and the flow never stall. */
const readTime = (text: string) => Math.max(2400, text.length * 55);

/** One per screen. `stop()` silences it and makes every pending line a no-op. */
export function createVoice() {
  let dead = false;
  let current: { stop(): void } | null = null;

  const play = async (src: string) => {
    const c = playClip(src);
    current = c;
    await c.done;
  };

  async function line(key: string, text: string) {
    if (dead) return;
    try {
      await play(clipUrl(key));
    } catch {
      if (!dead) await sleep(readTime(text));
    }
  }

  /** Live ElevenLabs speech; falls back to the pre-rendered clip `fallbackKey`. */
  async function live(text: string, fallbackKey: string) {
    if (dead) return;
    try {
      const r = await fetch("/api/eleven/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) throw new Error("tts");
      const url = URL.createObjectURL(await r.blob());
      if (dead) return URL.revokeObjectURL(url);
      try {
        await play(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      return;
    } catch {
      /* fall through to the fixed script */
    }
    await line(fallbackKey, text);
  }

  return {
    line,
    live,
    stopped: () => dead,
    stop() {
      dead = true;
      current?.stop();
    },
  };
}

/** Recorded audio (Blob → ElevenLabs Scribe) or typed text → judged result. */
export async function submitReport(input: Blob | string): Promise<JudgeResult> {
  let init: RequestInit;
  if (typeof input === "string") {
    init = { headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input }) };
  } else {
    const fd = new FormData();
    fd.append("file", input, `report.${input.type.includes("mp4") ? "m4a" : "webm"}`);
    init = { body: fd };
  }
  const res = await fetch("/api/eleven/report", { method: "POST", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `report failed (${res.status})`);
  return data as JudgeResult;
}
