import { useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { createVoice, submitReport } from "../eleven";
import { HOLDING, INSPECTOR, REPORT_ASK, reportAtom } from "../inspector";
import { screenAtom } from "../state";
import { Backdrop, btnGhost, btnPrimary, Icon, Img, label } from "../ui";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const MIME = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

export default function Report() {
  const setScreen = useSetAtom(screenAtom);
  const setReport = useSetAtom(reportAtom);
  const [phase, setPhase] = useState<"idle" | "recording" | "judging">("idle");
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState("");
  const [typed, setTyped] = useState(false);
  const [text, setText] = useState("");
  const voice = useRef(createVoice());
  const rec = useRef<MediaRecorder | null>(null);
  const parts = useRef<Blob[]>([]);
  const t0 = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  // the inspector asks for your report; if autoplay is blocked (opened via #report) he asks on your first tap
  useEffect(() => {
    voice.current = createVoice();
    const askOnTap = () => void voice.current.line("report-ask", REPORT_ASK);
    void voice.current.line("report-ask", REPORT_ASK, () =>
      window.addEventListener("pointerdown", askOnTap, { once: true }),
    );
    return () => {
      window.removeEventListener("pointerdown", askOnTap);
      voice.current.stop();
      clearInterval(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function submit(input: Blob | string) {
    setPhase("judging");
    setError("");
    const v = voice.current;
    const hold = Math.floor(Math.random() * HOLDING.length);
    try {
      // the holding line covers the wait; the verdict opens once both are done
      const [result] = await Promise.all([submitReport(input), v.line(`hold-${hold + 1}`, HOLDING[hold])]);
      if (v.stopped()) return;
      setReport(result);
      setScreen("verdict");
    } catch (e) {
      v.stop();
      voice.current = createVoice();
      setError(e instanceof Error ? e.message : String(e));
      setPhase("idle");
    }
  }

  async function start() {
    voice.current.stop();
    voice.current = createVoice();
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mimeType = MIME.find((m) => MediaRecorder.isTypeSupported(m));
      const r = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      parts.current = [];
      r.ondataavailable = (e) => e.data.size && parts.current.push(e.data);
      r.start();
      rec.current = r;
      t0.current = Date.now();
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
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    r.onstop = () => {
      r.stream.getTracks().forEach((t) => t.stop());
      if (Date.now() - t0.current < 1500) {
        setPhase("idle");
        return setError("That was too short, Sam. Tell me the whole story.");
      }
      void submit(new Blob(parts.current, { type: r.mimeType }));
    };
    r.stop();
  }

  return (
    <>
      <Backdrop dim={0.7} />
      <div className="relative flex flex-1 flex-col items-center overflow-y-auto px-5 pb-8 text-center">
        <Img src={INSPECTOR.image} alt={INSPECTOR.name} className="mt-4 size-24 rounded-full border-2 border-brass/60" />
        <h2 className="mt-3 font-display text-2xl font-bold">{INSPECTOR.name}</h2>
        <p className={`mt-1 ${label}`}>{phase === "recording" ? `Recording ${fmt(secs)}` : "On the line"}</p>

        <p className="mt-5 font-display text-xl">Your report</p>
        <div className="mt-3 grid w-full grid-cols-2 gap-2.5">
          {["Who", "Weapon", "How", "Why"].map((k) => (
            <div key={k} className="rounded-md bg-parchment px-3 py-2 text-left text-ink shadow-[0_6px_16px_rgba(0,0,0,.5)]">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-blood">{k}</p>
            </div>
          ))}
        </div>

        {phase === "judging" ? (
          <p className="my-auto animate-pulse font-display text-xl">The inspector is checking the file…</p>
        ) : (
          <div className="mt-auto flex w-full flex-col items-center gap-2 pt-6">
            {typed ? (
              <>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Who did it, with what, how, and why…"
                  className="h-32 w-full resize-none rounded-lg bg-parchment p-3 text-sm text-ink placeholder:text-ink/40"
                />
                <button className={`${btnPrimary} w-full`} disabled={!text.trim()} onClick={() => submit(text)}>
                  Submit report
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={phase === "recording" ? stop : start}
                  aria-label={phase === "recording" ? "Finish report" : "Start recording"}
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
                  {phase === "recording" ? "Finish report" : "Tap to start your report"}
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
        )}
      </div>
    </>
  );
}
