import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { AlreadyCalled, getToken } from "../api";
import { Mic, Player } from "../audio";
import { CASE, SUSPECT_LLM } from "../case";
import { Realtime } from "../realtime";
import { activeSuspectAtom, interviewedAtom, screenAtom, tabAtom } from "../state";
import { btnGhost, Confirm, Icon, Img, label, Waveform } from "../ui";

/** One call per suspect, this long. */
export const CALL_SECONDS = 180;
/** Seconds left when the warning shows and the suspect gets the hidden last-call hint. */
export const WARN_AT = 30;

type Phase =
  | { k: "mic" } // asking for the microphone; the call isn't spent yet
  | { k: "nomic" }
  | { k: "dialing" }
  | { k: "failed"; msg: string } // token never minted; the call isn't spent
  | { k: "live" }
  | { k: "ended" }
  | { k: "dropped" };

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Interview() {
  const activeId = useAtomValue(activeSuspectAtom);
  const setScreen = useSetAtom(screenAtom);
  const setTab = useSetAtom(tabAtom);
  const setInterviewed = useSetAtom(interviewedAtom);
  const suspect = CASE.suspects.find((s) => s.id === activeId) ?? CASE.suspects[0];
  const first = suspect.name.split(" ")[0];

  const [phase, setPhase] = useState<Phase>({ k: "mic" });
  const [left, setLeft] = useState(CALL_SECONDS);
  const [speaking, setSpeaking] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const rt = useRef<Realtime | null>(null);
  const teardown = useRef<() => void>(() => {});

  const backToSuspects = () => {
    setTab("suspects");
    setScreen("hub");
  };
  const markCalled = () => setInterviewed((a) => (a.includes(suspect.id) ? a : [...a, suspect.id]));

  /** Stop everything, show the end state briefly, return to the Suspects tab. */
  const finish = (k: "ended" | "dropped") => {
    teardown.current();
    setPhase({ k });
    setTimeout(backToSuspects, k === "ended" ? 1500 : 2000);
  };

  useEffect(() => {
    let dead = false;
    const mic = new Mic();
    const player = new Player();
    player.onChange = setSpeaking;
    teardown.current = () => {
      dead = true;
      rt.current?.close();
      rt.current = null;
      mic.stop();
      player.stop();
      player.onChange = () => {};
    };

    (async () => {
      try {
        await mic.start();
      } catch {
        if (!dead) setPhase({ k: "nomic" });
        return;
      }
      if (dead) return;
      setPhase({ k: "dialing" });

      let token: string;
      try {
        token = await getToken(suspect.id);
      } catch (e) {
        if (dead) return;
        mic.stop();
        if (e instanceof AlreadyCalled) {
          markCalled();
          return finish("ended");
        }
        return setPhase({ k: "failed", msg: e instanceof Error ? e.message : String(e) });
      }
      markCalled(); // spent from here, whatever happens next
      if (dead) return;

      try {
        const r = await Realtime.connect(
          token,
          { instructions: suspect.prompt, voice: suspect.voice, model: SUSPECT_LLM },
          {
            onAudio: (pcm) => player.push(pcm),
            onSpeechStart: () => player.stop(),
            onResponseStart: () => {},
            onResponseDone: () => {},
            onError: (m) => console.warn("voice:", m),
            onClose: () => !dead && finish("dropped"),
          },
        );
        if (dead) return r.close();
        rt.current = r;
        mic.onChunk = (pcm) => r.appendAudio(pcm);
        r.say(suspect.greeting);
        setPhase({ k: "live" });
      } catch {
        if (!dead) finish("dropped");
      }
    })();

    return () => teardown.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // countdown, only while the line is open
  const live = phase.k === "live";
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (!live) return;
    if (left === WARN_AT) rt.current?.nudge(suspect.lastCallHint);
    if (left === 0) finish("ended");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, live]);

  const status =
    phase.k === "mic"
      ? "Checking microphone…"
      : phase.k === "dialing"
        ? "Calling…"
        : phase.k === "ended"
          ? "Call ended"
          : phase.k === "dropped"
            ? "Line dropped"
            : phase.k === "live"
              ? speaking
                ? `${first} is speaking…`
                : "On call"
              : "";

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <Img src={suspect.image} alt={suspect.name} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-linear-to-b from-black/60 via-night/10 to-night" />
      {speaking && <div className="pointer-events-none absolute inset-0 animate-pulse ring-2 ring-inset ring-signal" />}

      <div className="relative flex flex-col items-center pt-6 text-center">
        <p className={label}>{suspect.role}</p>
        <h2 className="mt-1 font-display text-3xl font-bold">{suspect.name}</h2>
        <p
          className={`mt-2 font-mono text-2xl tabular-nums ${live && left <= WARN_AT ? "text-blood-bright" : "text-parchment"}`}
          aria-label="Time left on this call"
        >
          {mmss(left)}
        </p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-fog">{status}</p>
      </div>

      <div className="relative mt-auto flex flex-col items-center gap-4 px-6 pb-10">
        {live && left <= WARN_AT && left > 0 && (
          <p className="animate-rise rounded-full bg-blood/80 px-4 py-2 text-sm">30 seconds left on this call.</p>
        )}

        {phase.k === "nomic" && (
          <Notice text="Microphone needed for the call. Allow it and try again. Your call hasn't been used." onBack={backToSuspects} />
        )}
        {phase.k === "failed" && (
          <Notice text={`Couldn't place the call: ${phase.msg}. Your call hasn't been used.`} onBack={backToSuspects} />
        )}

        {speaking && <Waveform />}

        {(phase.k === "dialing" || live) && (
          <button
            aria-label="Hang up"
            onClick={() => (live ? setConfirming(true) : finish("ended"))}
            className="grid size-18 place-items-center rounded-full bg-blood-bright text-parchment shadow-[0_0_24px_rgba(192,57,43,.45)] transition active:scale-95"
          >
            <Icon name="phone" className="size-8 rotate-[135deg]" />
          </button>
        )}
      </div>

      {confirming && (
        <Confirm
          title={`End call? You can't call ${first} again.`}
          confirm="End call"
          cancel="Keep talking"
          onConfirm={() => {
            setConfirming(false);
            finish("ended");
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

function Notice({ text, onBack }: { text: string; onBack: () => void }) {
  return (
    <div className="w-full rounded-xl border border-blood-bright/60 bg-blood/30 p-4 text-sm backdrop-blur">
      <p>{text}</p>
      <button className={`${btnGhost} mt-3 h-10 w-full`} onClick={onBack}>
        Back to suspects
      </button>
    </div>
  );
}
