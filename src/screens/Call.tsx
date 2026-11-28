import { useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { tts } from "../api";
import { playClip, sleep, unlockAudio } from "../audio";
import { CASE } from "../case";
import { screenAtom } from "../state";
import { Backdrop, btnDanger, Icon, Img, label } from "../ui";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Call() {
  const setScreen = useSetAtom(screenAtom);
  const [live, setLive] = useState(false);
  const [spoken, setSpoken] = useState<string[]>([]);
  const [secs, setSecs] = useState(0);
  const cancelled = useRef(false);
  const clip = useRef<{ stop(): void } | null>(null);

  useEffect(
    () => () => {
      cancelled.current = true;
      clip.current?.stop();
    },
    [],
  );

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [live]);

  const play = async (src: string) => {
    const c = playClip(src);
    clip.current = c;
    await c.done;
  };

  // pre-rendered mp3 -> live TTS -> silent timed caption (call never blocks on audio)
  async function speak(i: number, line: string) {
    try {
      await play(`/audio/intro-${i}.mp3`);
      return;
    } catch {
      /* not pre-rendered */
    }
    if (cancelled.current) return;
    try {
      const r = await tts(line, CASE.inspector.voice);
      if (cancelled.current) return;
      await play(`data:audio/mpeg;base64,${r.audioContent}`);
      return;
    } catch {
      /* no keys / offline */
    }
    if (!cancelled.current) await sleep(Math.max(2400, line.length * 55));
  }

  async function answer() {
    unlockAudio();
    setLive(true);
    for (const [i, line] of CASE.introCall.entries()) {
      if (cancelled.current) return;
      setSpoken((s) => [...s, line]);
      await speak(i, line);
    }
    await sleep(900);
    if (!cancelled.current) setScreen("hub");
  }

  const hangUp = () => {
    cancelled.current = true;
    clip.current?.stop();
    setScreen("hub");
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
            <Img src={CASE.inspector.image} alt={CASE.inspector.name} className="relative size-40 rounded-full border-2 border-brass/60" />
          </div>
          <h2 className="mt-5 font-display text-3xl font-bold">{CASE.inspector.name}</h2>
          <p className={`mt-1 ${label}`}>{live ? fmt(secs) : "Incoming call…"}</p>
        </div>

        {live && (
          <div className="mt-auto mb-8 min-h-32 w-full">
            {previous && <p className="mb-3 text-sm text-fog/70">{previous}</p>}
            {current && <p className="animate-rise text-lg leading-snug text-parchment">{current}</p>}
          </div>
        )}

        <div className={`${live ? "" : "mt-auto"} flex items-center gap-14`}>
          <button className={btnDanger} onClick={hangUp} aria-label={live ? "Hang up" : "Decline"}>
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
