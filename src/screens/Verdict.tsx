import { useAtom, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { resetCalls } from "../api";
import { createVoice } from "../eleven";
import { chatPhaseAtom, INSPECTOR, PART_MAX, reportAtom, verdictChat } from "../inspector";
import { interviewedAtom, screenAtom, tabAtom } from "../state";
import { Backdrop, btnPrimary, Icon, Img, label } from "../ui";

const ROWS = [
  ["who", "Who"],
  ["weapon", "Weapon"],
  ["how", "How"],
  ["why", "Why"],
] as const;

export default function Verdict() {
  const [v, setReport] = useAtom(reportAtom);
  const setScreen = useSetAtom(screenAtom);
  const setInterviewed = useSetAtom(interviewedAtom);
  const setTab = useSetAtom(tabAtom);
  const setChatPhase = useSetAtom(chatPhaseAtom);
  const [spoken, setSpoken] = useState(false);
  const voice = useRef(createVoice());

  // the inspector reads his verdict aloud (live), or the fixed script if live speech fails
  useEffect(() => {
    if (!v) return;
    voice.current = createVoice();
    const me = voice.current;
    const reply = v.inspector_reply || "";
    void (reply ? me.live(reply, `verdict-${v.verdict_type}`) : me.line(`verdict-${v.verdict_type}`, "")).then(() =>
      setSpoken(true),
    );
    return () => me.stop();
  }, [v]);

  if (!v) return null;

  const playAgain = () => {
    void resetCalls().catch(() => {});
    voice.current.stop();
    setReport(null);
    setInterviewed([]);
    setTab("evidence");
    setChatPhase("intro");
    setScreen("start");
  };

  const [closing, score] = verdictChat(v.pass, v.total);

  return (
    <>
      <Backdrop dim={0.75} />
      <div className="relative flex flex-1 flex-col items-center overflow-y-auto px-5 pb-8 text-center">
        <div className="mt-2 flex items-center gap-3 self-start">
          <Img src={INSPECTOR.image} alt={INSPECTOR.name} className="size-10 rounded-full border border-brass/60" />
          <div className="text-left">
            <p className="font-display text-lg font-bold leading-tight">{INSPECTOR.name}</p>
            <p className={label}>{spoken ? "Call ended" : "On the line"}</p>
          </div>
        </div>

        <div
          className={`mt-5 animate-stamp rounded-md border-4 border-double px-5 py-2 font-display text-4xl font-extrabold uppercase tracking-wide ${
            v.pass ? "border-brass text-brass" : "border-blood-bright text-blood-bright"
          }`}
        >
          {v.pass ? "Case solved" : "Case cold"}
        </div>

        {v.inspector_reply && <p className="mt-5 max-w-[34ch] animate-rise text-base leading-snug">“{v.inspector_reply}”</p>}

        {spoken && (
          <div className="mt-5 flex w-full flex-col gap-2 text-left">
            <p className="max-w-[80%] animate-rise rounded-3xl rounded-bl-md bg-charcoal px-4 py-2.5">{closing}</p>
            <p className="max-w-[80%] animate-rise rounded-3xl rounded-bl-md bg-charcoal px-4 py-2.5 font-mono text-lg">{score}</p>
          </div>
        )}

        <div className="mt-5 w-full space-y-2 rounded-lg bg-parchment p-4 text-left text-ink shadow-[0_10px_30px_rgba(0,0,0,.6)]">
          {ROWS.map(([k, name]) => {
            const p = v[k];
            const full = p.score === PART_MAX[k];
            return (
              <div key={k} className="flex items-start gap-3 border-b border-brass/40 pb-2 last:border-0 last:pb-0">
                <span className={`mt-0.5 ${full ? "text-emerald-800" : p.score ? "text-brass" : "text-blood"}`}>
                  <Icon name={p.score ? "check" : "x"} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex justify-between font-mono text-xs font-bold uppercase tracking-[0.18em]">
                    <span>{name}</span>
                    <span>
                      {p.score}/{PART_MAX[k]}
                    </span>
                  </p>
                  <p className="text-sm">{p.reason}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 max-w-[36ch] text-xs italic text-fog">You said: {v.transcript}</p>

        <button className={`${btnPrimary} mt-6 w-full`} onClick={playAgain}>
          Play again
        </button>
      </div>
    </>
  );
}
