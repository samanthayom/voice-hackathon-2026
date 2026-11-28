import { useAtom, useSetAtom } from "jotai";
import { useEffect } from "react";
import { resetCalls, tts } from "../api";
import { playClip } from "../audio";
import { CASE } from "../case";
import { interviewedAtom, screenAtom, tabAtom, verdictAtom } from "../state";
import type { Breakdown } from "../types";
import { Backdrop, btnPrimary, Icon, label } from "../ui";

const ROWS: [keyof Breakdown, string][] = [
  ["who", "Who"],
  ["weapon", "Weapon"],
  ["how", "How"],
  ["why", "Why"],
];

export default function Verdict() {
  const [v, setVerdict] = useAtom(verdictAtom);
  const setScreen = useSetAtom(screenAtom);
  const setInterviewed = useSetAtom(interviewedAtom);
  const setTab = useSetAtom(tabAtom);

  useEffect(() => {
    if (!v) return;
    let dead = false;
    let clip: { stop(): void } | null = null;
    tts(v.debrief, CASE.inspector.voice)
      .then((r) => {
        if (dead) return;
        const c = playClip(`data:audio/mpeg;base64,${r.audioContent}`);
        c.done.catch(() => {});
        clip = c;
      })
      .catch(() => {});
    return () => {
      dead = true;
      clip?.stop();
    };
  }, [v]);

  if (!v) return null;

  const playAgain = () => {
    void resetCalls().catch(() => {});
    setVerdict(null);
    setInterviewed([]);
    setTab("evidence");
    setScreen("start");
  };

  return (
    <>
      <Backdrop dim={0.75} />
      <div className="relative flex flex-1 flex-col items-center overflow-y-auto px-5 pb-8 text-center">
        <p className={`mt-4 ${label}`}>The inspector's verdict</p>
        <div
          className={`mt-6 animate-stamp rounded-md border-4 border-double px-5 py-2 font-display text-4xl font-extrabold uppercase tracking-wide ${
            v.solved ? "border-brass text-brass" : "border-blood-bright text-blood-bright"
          }`}
        >
          {v.solved ? "Case solved" : "Case cold"}
        </div>
        <p className="mt-4 font-mono text-3xl">{v.score}/4</p>

        <div className="mt-5 w-full space-y-2 rounded-lg bg-parchment p-4 text-left text-ink shadow-[0_10px_30px_rgba(0,0,0,.6)]">
          {ROWS.map(([k, name]) => {
            const b = v.breakdown[k];
            return (
              <div key={k} className="flex items-start gap-3 border-b border-brass/40 pb-2 last:border-0 last:pb-0">
                <span className={`mt-0.5 ${b.correct ? "text-emerald-800" : "text-blood"}`}>
                  <Icon name={b.correct ? "check" : "x"} className="size-5" />
                  <span className="sr-only">{b.correct ? "Correct" : "Wrong"}</span>
                </span>
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-[0.18em]">{name}</p>
                  <p className="text-sm">{b.note}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 max-w-[34ch] animate-rise text-lg leading-snug">“{v.debrief}”</p>
        <p className="mt-4 max-w-[36ch] text-xs italic text-fog">You said: {v.transcript}</p>

        <button className={`${btnPrimary} mt-6 w-full`} onClick={playAgain}>
          Play again
        </button>
      </div>
    </>
  );
}
