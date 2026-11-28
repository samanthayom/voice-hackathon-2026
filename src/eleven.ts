// Client helpers for the inspector's voice (ElevenLabs). Pre-rendered clips first, live TTS only for the verdict.
import { getCtx, playClip, sleep, wavB64 } from "./audio";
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

  /** `onBlocked` runs instead of the reading-time wait when the browser's autoplay policy refused the clip. */
  async function line(key: string, text: string, onBlocked?: () => void) {
    if (dead) return;
    try {
      await play(clipUrl(key));
    } catch (e) {
      if (onBlocked && (e as DOMException)?.name === "NotAllowedError") return onBlocked();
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

async function post(input: Blob | string): Promise<JudgeResult> {
  let init: RequestInit;
  if (typeof input === "string") {
    init = { headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input }) };
  } else {
    const ext = input.type.includes("wav") ? "wav" : input.type.includes("mp4") ? "m4a" : "webm";
    const fd = new FormData();
    fd.append("file", input, `report.${ext}`);
    init = { body: fd };
  }
  const res = await fetch("/api/eleven/report", { method: "POST", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `report failed (${res.status})`);
  return data as JudgeResult;
}

/** Decode a browser recording to a 24 kHz mono 16-bit WAV (the context resamples while decoding). */
async function toWav(blob: Blob): Promise<Blob> {
  const buf = await getCtx().decodeAudioData(await blob.arrayBuffer());
  const f = buf.getChannelData(0);
  const pcm = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) pcm[i] = Math.round(Math.max(-1, Math.min(1, f[i])) * 32767);
  return (await fetch(`data:audio/wav;base64,${wavB64([pcm])}`)).blob();
}

/** Recorded audio (Blob → ElevenLabs Scribe) or typed text → judged result.
 *  If Scribe rejects the browser's WebM/MP4, retries once as WAV. */
export async function submitReport(input: Blob | string): Promise<JudgeResult> {
  try {
    return await post(input);
  } catch (e) {
    if (typeof input === "string" || input.type.includes("wav") || !(e instanceof Error) || !e.message.startsWith("stt:")) throw e;
    return post(await toWav(input));
  }
}
