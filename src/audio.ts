export const RATE = 24000;

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

let ctx: AudioContext | null = null;
export function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext({ sampleRate: RATE });
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
/** Call from a click handler (autoplay policy). */
export const unlockAudio = () => void getCtx();

export function bytesToB64(u8: Uint8Array): string {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

export const pcmToB64 = (pcm: Int16Array) =>
  bytesToB64(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength));

export function b64ToPcm(b64: string): Int16Array {
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Int16Array(u8.buffer, 0, Math.floor(u8.length / 2));
}

/** 24 kHz mono 16-bit WAV, base64 (Inworld STT does not list WebM). */
export function wavB64(chunks: Int16Array[]): string {
  const len = chunks.reduce((n, c) => n + c.length, 0);
  const v = new DataView(new ArrayBuffer(44 + len * 2));
  const w = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, "RIFF");
  v.setUint32(4, 36 + len * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, len * 2, true);
  let o = 44;
  for (const c of chunks) for (let i = 0; i < c.length; i++, o += 2) v.setInt16(o, c[i], true);
  return bytesToB64(new Uint8Array(v.buffer));
}

/** Mic -> PCM16 24 kHz chunks (~85 ms). ScriptProcessor is deprecated but works everywhere. */
export class Mic {
  onChunk: (pcm: Int16Array) => void = () => {};
  private stream?: MediaStream;
  private src?: MediaStreamAudioSourceNode;
  private node?: ScriptProcessorNode;

  async start() {
    const c = getCtx();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    this.src = c.createMediaStreamSource(this.stream);
    this.node = c.createScriptProcessor(2048, 1, 1);
    this.node.onaudioprocess = (e) => {
      const f = e.inputBuffer.getChannelData(0);
      const pcm = new Int16Array(f.length);
      for (let i = 0; i < f.length; i++) {
        const s = Math.max(-1, Math.min(1, f[i]));
        pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      this.onChunk(pcm);
    };
    this.src.connect(this.node);
    this.node.connect(c.destination); // outputs silence; required for onaudioprocess to fire
  }

  stop() {
    this.node?.disconnect();
    this.src?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.node = this.src = this.stream = undefined;
  }
}

/** Gapless PCM16 playback queue with instant stop (barge-in). */
export class Player {
  onChange: (playing: boolean) => void = () => {};
  private t = 0;
  private sources = new Set<AudioBufferSourceNode>();

  push(pcm: Int16Array) {
    const c = getCtx();
    const buf = c.createBuffer(1, pcm.length, RATE);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.connect(c.destination);
    const at = Math.max(c.currentTime, this.t);
    s.start(at);
    this.t = at + buf.duration;
    if (!this.sources.size) this.onChange(true);
    this.sources.add(s);
    s.onended = () => {
      this.sources.delete(s);
      if (!this.sources.size) this.onChange(false);
    };
  }

  stop() {
    const had = this.sources.size > 0;
    this.sources.forEach((s) => {
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    this.sources.clear();
    this.t = 0;
    if (had) this.onChange(false);
  }
}

/** Play an mp3 url / data-uri. `done` rejects if the file is missing or undecodable. */
export function playClip(src: string) {
  const a = new Audio(src);
  const done = new Promise<void>((res, rej) => {
    a.onended = () => res();
    a.onerror = () => rej(new Error("audio"));
    a.play().catch(rej);
  });
  return {
    done,
    stop: () => {
      a.onended = a.onerror = null;
      a.pause();
    },
  };
}
