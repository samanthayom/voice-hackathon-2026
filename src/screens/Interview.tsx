import { useSetAtom, useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";
import { getToken } from "../api";
import { Mic, Player } from "../audio";
import { CASE, SUSPECT_LLM } from "../case";
import { Realtime, type RtHandlers } from "../realtime";
import { activeSuspectAtom, interviewedAtom, screenAtom, tabAtom } from "../state";
import type { Evidence } from "../types";
import { btnGhost, Icon, Img, label, Waveform } from "../ui";

type Line = { id: number; role: "you" | "them" | "note"; text: string };
type Status = "connecting" | "ready" | "error";

export default function Interview() {
  const activeId = useAtomValue(activeSuspectAtom);
  const setScreen = useSetAtom(screenAtom);
  const setTab = useSetAtom(tabAtom);
  const setInterviewed = useSetAtom(interviewedAtom);
  const suspect = CASE.suspects.find((s) => s.id === activeId) ?? CASE.suspects[0];

  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");
  const [micOk, setMicOk] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [player] = useState(() => new Player());

  const rt = useRef<Realtime | null>(null);
  const mic = useRef<Mic | null>(null);
  const holding = useRef(false);
  const pressedAt = useRef(0);
  const nextId = useRef(0);
  const themId = useRef<number | null>(null);
  const youId = useRef<number | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const add = (role: Line["role"], t: string) => {
    const id = nextId.current++;
    setLines((ls) => [...ls, { id, role, text: t }]);
    return id;
  };
  const patch = (id: number, fn: (t: string) => string) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, text: fn(l.text) } : l)));

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  // connect (and reconnect on retry)
  useEffect(() => {
    let dead = false;
    setStatus("connecting");
    setError("");
    player.onChange = setSpeaking;

    const handlers: RtHandlers = {
      onAudio: (pcm) => player.push(pcm),
      onAssistantText: (d) => {
        if (themId.current === null) themId.current = add("them", "");
        patch(themId.current, (t) => t + d);
      },
      onUserText: (t) => {
        if (youId.current !== null) {
          const id = youId.current;
          youId.current = null;
          patch(id, () => t);
        } else add("you", t);
      },
      onSpeechStart: () => {},
      onResponseStart: () => (themId.current = null),
      onResponseDone: () => (themId.current = null),
      onError: (m) => setBanner(m),
      onClose: () => {},
    };

    (async () => {
      try {
        const m = new Mic();
        m.onChunk = (pcm) => {
          if (holding.current) rt.current?.appendAudio(pcm);
        };
        m.start()
          .then(() => (dead ? m.stop() : (mic.current = m)))
          .catch(() => setMicOk(false));
        const { token } = await getToken();
        const r = await Realtime.connect(
          token,
          { instructions: suspect.prompt, voice: suspect.voice, model: SUSPECT_LLM },
          handlers,
        );
        if (dead) return r.close();
        rt.current = r;
        setStatus("ready");
      } catch (e) {
        if (!dead) {
          setError(e instanceof Error ? e.message : String(e));
          setStatus("error");
        }
      }
    })();

    return () => {
      dead = true;
      rt.current?.close();
      rt.current = null;
      mic.current?.stop();
      mic.current = null;
      player.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const press = () => {
    if (status !== "ready" || !micOk || holding.current) return;
    player.stop();
    rt.current?.cancel();
    holding.current = true;
    pressedAt.current = Date.now();
    setListening(true);
  };
  const release = () => {
    if (!holding.current) return;
    holding.current = false;
    setListening(false);
    if (Date.now() - pressedAt.current < 350) return rt.current?.clearAudio(); // accidental tap
    youId.current = add("you", "…");
    rt.current?.commitAndRespond();
  };

  // spacebar = push-to-talk
  useEffect(() => {
    const typing = (e: KeyboardEvent) => ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName);
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || typing(e)) return;
      e.preventDefault();
      press();
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && release();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, micOk]);

  const ask = (q: string) => {
    if (status !== "ready" || !q.trim()) return;
    player.stop();
    rt.current?.cancel();
    add("you", q.trim());
    rt.current?.sendText(q.trim());
  };

  const present = (ev: Evidence) => {
    if (status !== "ready") return;
    player.stop();
    rt.current?.cancel();
    add("note", `You presented: ${ev.name}`);
    rt.current?.sendText(
      `[The detective places this evidence in front of you: ${ev.name} — ${ev.description} React to it, in character.]`,
    );
  };

  const leave = () => {
    setInterviewed((a) => (a.includes(suspect.id) ? a : [...a, suspect.id]));
    setTab("suspects");
    setScreen("hub");
  };

  const caption =
    status === "connecting"
      ? "Connecting…"
      : status === "error"
        ? "Connection lost"
        : listening
          ? "Listening…"
          : speaking
            ? `${suspect.name.split(" ")[0]} is speaking…`
            : micOk
              ? "Hold to speak (or press space)"
              : "Mic unavailable — type below";

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* portrait */}
      <div className="relative h-52 shrink-0">
        <Img src={suspect.image} alt={suspect.name} className="h-full w-full" />
        <div className="absolute inset-0 bg-linear-to-t from-night via-night/20 to-black/40" />
        {speaking && <div className="pointer-events-none absolute inset-0 animate-pulse ring-2 ring-inset ring-signal" />}
        <button
          onClick={leave}
          className="absolute right-4 top-12 rounded-full bg-black/50 px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest backdrop-blur"
        >
          End interview
        </button>
        <div className="absolute inset-x-5 bottom-2 flex items-end justify-between">
          <div>
            <p className={label}>{suspect.role}</p>
            <h2 className="font-display text-2xl font-bold">{suspect.name}</h2>
          </div>
          {speaking && <Waveform />}
        </div>
      </div>

      {/* transcript */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-2">
        {status === "error" && (
          <div className="rounded-xl border border-blood-bright/60 bg-blood/20 p-3 text-sm">
            <p>{error || "Line's bad, detective."}</p>
            <button className={`${btnGhost} mt-2 h-9`} onClick={() => setAttempt((a) => a + 1)}>
              Retry
            </button>
          </div>
        )}
        {banner && (
          <button onClick={() => setBanner("")} className="rounded-lg bg-blood/20 px-3 py-2 text-left text-xs text-blood-bright">
            {banner}
          </button>
        )}
        {lines.length === 0 && status === "ready" && (
          <p className="m-auto max-w-[28ch] text-center text-sm text-fog">
            {suspect.name} is waiting. Hold the button and ask your first question, or pick one below.
          </p>
        )}
        {lines.map((l) =>
          l.role === "note" ? (
            <p key={l.id} className="text-center font-mono text-[11px] uppercase tracking-widest text-brass">
              {l.text}
            </p>
          ) : (
            <p
              key={l.id}
              className={`max-w-[85%] animate-rise rounded-2xl px-3.5 py-2 text-sm ${
                l.role === "you" ? "ml-auto rounded-br-sm bg-brass text-ink" : "rounded-bl-sm bg-charcoal"
              }`}
            >
              {l.text || "…"}
            </p>
          ),
        )}
        <div ref={end} />
      </div>

      {/* controls */}
      <div className="shrink-0 border-t border-slate bg-charcoal/90 pb-6 pt-2">
        <div className="flex gap-2 overflow-x-auto px-4 pb-2">
          {suspect.openers.map((o) => (
            <button
              key={o}
              onClick={() => ask(o)}
              disabled={status !== "ready"}
              className="shrink-0 rounded-full border border-slate px-3 py-1.5 text-xs text-parchment disabled:opacity-40"
            >
              {o}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto px-4 pb-2">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-fog">Present</span>
          {CASE.evidence.map((ev) => (
            <button
              key={ev.id}
              onClick={() => present(ev)}
              disabled={status !== "ready"}
              title={ev.name}
              className="shrink-0 rounded-sm bg-parchment p-0.5 transition active:scale-95 disabled:opacity-40"
            >
              <Img src={ev.image} alt={ev.name} className="size-10" />
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-1.5 pt-1">
          <button
            aria-label="Hold to speak"
            disabled={status !== "ready" || !micOk}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              press();
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative grid size-24 touch-none select-none place-items-center rounded-full text-ink transition disabled:opacity-40 ${
              listening
                ? "scale-110 bg-blood-bright text-parchment"
                : "bg-brass shadow-[0_0_24px_rgba(201,162,39,.35)]"
            }`}
          >
            {listening && <span className="absolute inset-0 animate-ring rounded-full bg-blood-bright/60" />}
            <Icon name="mic" className="relative size-9" />
          </button>
          <p className="font-mono text-[11px] uppercase tracking-widest text-fog">{caption}</p>
        </div>

        <form
          className="flex gap-2 px-4 pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
            setText("");
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type instead…"
            className="h-10 min-w-0 flex-1 rounded-full border border-slate bg-night px-4 text-sm placeholder:text-fog"
          />
          <button className={`${btnGhost} h-10 px-4`} disabled={status !== "ready" || !text.trim()}>
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
