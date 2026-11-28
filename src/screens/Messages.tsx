import { useAtomValue, useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { chatPhaseAtom, INSPECTOR, INTRO_CHAT, OPEN_CASE_FILE, POST_BRIEFING } from "../inspector";
import { screenAtom } from "../state";
import { btnGhost, btnPrimary, Img, TypingDots } from "../ui";

const them = "max-w-[80%] animate-rise rounded-3xl rounded-bl-md bg-charcoal px-4 py-2.5";

/** One chat screen, three moods: first contact, "Sam. Pick up." after a declined call, and the post-briefing nudges. */
export default function Messages() {
  const setScreen = useSetAtom(screenAtom);
  const phase = useAtomValue(chatPhaseAtom);
  const msgs = phase === "post-briefing" ? POST_BRIEFING : INTRO_CHAT.messages;
  const [shown, setShown] = useState(phase === "declined" ? msgs.length : 0);
  const [choice, setChoice] = useState<"accept" | "wait" | null>(null);
  const [reply, setReply] = useState(false);
  const [pickUp, setPickUp] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // inspector messages arrive one by one
  useEffect(() => {
    if (shown >= msgs.length) return;
    const t = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 1100 : 1500);
    return () => clearTimeout(t);
  }, [shown, msgs.length]);

  // after a choice: his reply, then the phone rings
  useEffect(() => {
    if (!choice) return;
    const a = setTimeout(() => setReply(true), 1800);
    const b = setTimeout(() => setScreen("call"), 3600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [choice, setScreen]);

  // declined the call: "Sam. Pick up." then it rings again
  useEffect(() => {
    if (phase !== "declined") return;
    const a = setTimeout(() => setPickUp(true), 500);
    const b = setTimeout(() => setScreen("call"), 2400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [phase, setScreen]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [shown, choice, reply, pickUp]);

  const typing = shown < msgs.length || (!!choice && !reply);
  const done = shown >= msgs.length;

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate bg-charcoal/80 px-5 pb-3 pt-1 backdrop-blur">
        <Img src={INSPECTOR.image} alt={INSPECTOR.name} className="size-10 rounded-full" />
        <div>
          <p className="font-display text-lg font-bold leading-tight">{INSPECTOR.name}</p>
          <p className="font-mono text-[11px] uppercase tracking-widest text-fog">{INSPECTOR.subtitle}</p>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        {msgs.slice(0, shown).map((m, i) => (
          <p key={i} className={them}>
            {m}
          </p>
        ))}
        {choice && (
          <p className="ml-auto max-w-[80%] animate-rise rounded-3xl rounded-br-md bg-brass px-4 py-2.5 font-medium text-ink">
            {choice === "accept" ? INTRO_CHAT.accept : INTRO_CHAT.wait}
          </p>
        )}
        {reply && <p className={them}>{choice === "accept" ? INTRO_CHAT.acceptReply : INTRO_CHAT.waitReply}</p>}
        {pickUp && <p className={them}>{INTRO_CHAT.pickUp}</p>}
        {typing && <TypingDots />}
        <div ref={end} />
      </div>

      <div className="flex flex-col gap-2 px-5 pb-8 pt-2">
        {phase === "intro" && done && !choice && (
          <>
            <button className={`${btnPrimary} w-full animate-rise`} onClick={() => setChoice("accept")}>
              {INTRO_CHAT.accept}
            </button>
            <button className={`${btnGhost} w-full animate-rise`} onClick={() => setChoice("wait")}>
              {INTRO_CHAT.wait}
            </button>
          </>
        )}
        {phase === "post-briefing" && done && (
          <button className={`${btnPrimary} w-full animate-rise`} onClick={() => setScreen("hub")}>
            {OPEN_CASE_FILE}
          </button>
        )}
      </div>
    </>
  );
}
