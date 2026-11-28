import { useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { sleep, unlockAudio } from "../audio";
import { createVoice } from "../eleven";
import { BRIEFING, chatPhaseAtom, INSPECTOR } from "../inspector";
import { screenAtom } from "../state";
import { Backdrop, btnDanger, Icon, Img, label } from "../ui";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Call() {
  const setScreen = useSetAtom(screenAtom);
  const setChatPhase = useSetAtom(chatPhaseAtom);
  const [live, setLive] = useState(false);
  const [spoken, setSpoken] = useState<string[]>([]);
  const [secs, setSecs] = useState(0);
  const voice = useRef(createVoice());

  // a fresh voice per mount (also survives React's dev double-mount)
  useEffect(() => {
    voice.current = createVoice();
    return () => voice.current.stop();
  }, []);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [live]);

  const afterBriefing = () => {
    setChatPhase("post-briefing");
    setScreen("messages");
  };

  async function answer() {
    unlockAudio();
    setLive(true);
    const v = voice.current;
    for (const [i, line] of BRIEFING.entries()) {
      if (v.stopped()) return; // hung up or left the screen
      setSpoken((s) => [...s, line]);
      await v.line(`briefing-${i + 1}`, line);
    }
    await sleep(900);
    if (!v.stopped()) afterBriefing();
  }

  const decline = () => {
    setChatPhase("declined");
    setScreen("messages");
  };

  const hangUp = () => {
    voice.current.stop();
    afterBriefing();
  };

  const current = spoken.at(-1);
  const previous = spoken.at(-2);

  return (
    <>
      <Backdrop dim={0.3} />
      <div className="relative flex flex-1 flex-col items-center px-6 pb-10 text-center">
        <div className="mt-10 flex flex-col items-center">
          <div className="relative">
            {!live && <span className="absolute inset-0 animate-ring rounded-full bg-brass/40" />}
            <Img src={INSPECTOR.image} alt={INSPECTOR.name} className="relative size-40 rounded-full border-2 border-brass/60" />
          </div>
          <h2 className="mt-5 font-display text-3xl font-bold">{INSPECTOR.name}</h2>
          <p className={`mt-1 ${label}`}>{live ? fmt(secs) : "Incoming call…"}</p>
        </div>

        {live && (
          <div className="mt-auto mb-8 min-h-40 w-full">
            {previous && <p className="mb-3 text-sm text-fog/70">{previous}</p>}
            {current && <p className="animate-rise text-base leading-snug text-parchment">{current}</p>}
          </div>
        )}

        <div className={`${live ? "" : "mt-auto"} flex items-center gap-14`}>
          <button className={btnDanger} onClick={live ? hangUp : decline} aria-label={live ? "Hang up" : "Decline"}>
            <Icon name="phone" className="size-7 rotate-135" />
          </button>
          {!live && (
            <button
              onClick={answer}
              aria-label="Answer"
              className="relative grid size-16 place-items-center rounded-full bg-brass text-ink shadow-[0_0_24px_rgba(201,162,39,.5)] transition active:scale-95"
            >
              <span className="absolute inset-0 animate-ring rounded-full bg-brass/50" />
              <Icon name="phone" className="relative size-7" />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
