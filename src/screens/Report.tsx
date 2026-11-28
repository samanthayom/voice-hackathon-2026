import { useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { judge, tts } from "../api";
import { Mic, playClip, wavB64, RATE } from "../audio";
import { CASE } from "../case";
import { screenAtom, verdictAtom } from "../state";
import { Backdrop, btnGhost, btnPrimary, Icon, Img, label } from "../ui";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const GREETING = "Go ahead, detective. Who did it, with what, how, and why?";

export default function Report() {
  const setScreen = useSetAtom(screenAtom);
  const setVerdict = useSetAtom(verdictAtom);
  const [phase, setPhase] = useState<"idle" | "recording" | "judging">("idle");
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState(false);
  const [text, setText] = useState("");
  const mic = useRef<Mic | null>(null);
  const chunks = useRef<Int16Array[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const clip = useRef<{ stop(): void } | null>(null);

  // inspector prompts you (silent failure: the screen already says it)
  useEffect(() => {
    let dead = false;
    tts(GREETING, CASE.inspector.voice)
      .then((r) => {
        if (dead) return;
        const c = playClip(`data:audio/mpeg;base64,${r.audioContent}`);
        c.done.catch(() => {});
        clip.current = c;
      })
      .catch(() => {});
    return () => {
      dead = true;
      clip.current?.stop();
      clearInterval(timer.current);
      mic.current?.stop();
    };
  }, []);

  async function submit(input: { wavBase64: string } | { text: string }) {
    setPhase("judging");
    setError("");
    try {
      setVerdict(await judge(input));
      setScreen("verdict");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPhase("idle");
    }
  }

  async function start() {
    clip.current?.stop();
    setError("");
    try {
      const m = new Mic();
      chunks.current = [];
      m.onChunk = (p) => chunks.current.push(p);
      await m.start();
      mic.current = m;
      setSecs(0);
      timer.current = setInterval(() => setSecs((s) => s + 1), 1000);
      setPhase("recording");
    } catch {
      setError("Can't reach your microphone. Type your report instead.");
      setTyped(true);
    }
  }

  function stop() {
    clearInterval(timer.current);
    mic.current?.stop();
    mic.current = null;
    const samples = chunks.current.reduce((n, c) => n + c.length, 0);
    if (samples < RATE) {
      setPhase("idle");
      return setError("That was too short, detective. Tell me the whole story.");
    }
    void submit({ wavBase64: wavB64(chunks.current) });
  }

  return (
    <>
      <Backdrop dim={0.7} />
      <div className="relative flex flex-1 flex-col items-center overflow-y-auto px-5 pb-8 text-center">
        <Img src={CASE.inspector.image} alt={CASE.inspector.name} className="mt-4 size-24 rounded-full border-2 border-brass/60" />
        <h2 className="mt-3 font-display text-2xl font-bold">{CASE.inspector.name}</h2>
        <p className={`mt-1 ${label}`}>{phase === "recording" ? `Recording ${fmt(secs)}` : "On the line"}</p>

        <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
          {["Who", "Weapon", "How", "Why"].map((k) => (
            <div key={k} className="rounded-md bg-parchment px-3 py-2 text-left text-ink shadow-[0_6px_16px_rgba(0,0,0,.5)]">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-blood">{k}</p>
            </div>
          ))}
        </div>

        {phase === "judging" ? (
          <p className="my-auto animate-pulse font-display text-xl">The inspector is reviewing your report…</p>
        ) : (
          <>
            <div className="mt-auto flex flex-col items-center gap-2 pt-6">
              {typed ? (
                <>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Who did it, with what, how, and why…"
                    className="h-32 w-full resize-none rounded-lg bg-parchment p-3 text-sm text-ink placeholder:text-ink/40"
                  />
                  <button className={`${btnPrimary} w-full`} disabled={!text.trim()} onClick={() => submit({ text })}>
                    Submit report
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={phase === "recording" ? stop : start}
                    aria-label={phase === "recording" ? "Stop and submit" : "Start recording"}
                    className={`relative grid size-24 place-items-center rounded-full transition active:scale-95 ${
                      phase === "recording"
                        ? "bg-blood-bright text-parchment"
                        : "bg-brass text-ink shadow-[0_0_24px_rgba(201,162,39,.35)]"
                    }`}
                  >
                    {phase === "recording" && <span className="absolute inset-0 animate-ring rounded-full bg-blood-bright/60" />}
                    <Icon name={phase === "recording" ? "stop" : "mic"} className="relative size-9" />
                  </button>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-fog">
                    {phase === "recording" ? "Tap to finish & submit" : "Tap to start your report"}
                  </p>
                </>
              )}
              {error && <p className="max-w-[30ch] text-sm text-blood-bright">{error}</p>}
              <button className={`${btnGhost} mt-2 h-9 text-xs`} onClick={() => setTyped((t) => !t)} disabled={phase === "recording"}>
                {typed ? "Use voice instead" : "Type instead"}
              </button>
              <button className="mt-1 text-xs text-fog underline" onClick={() => setScreen("hub")} disabled={phase === "recording"}>
                Back to case file
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
