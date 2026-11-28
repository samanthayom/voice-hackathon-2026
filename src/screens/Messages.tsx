import { useSetAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { CASE } from "../case";
import { screenAtom } from "../state";
import { btnPrimary, Img, TypingDots } from "../ui";

const FOLLOW_UP = "Good. Let me ring you now.";

export default function Messages() {
  const setScreen = useSetAtom(screenAtom);
  const msgs = CASE.introMessages;
  const [shown, setShown] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [followUp, setFollowUp] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // inspector messages arrive one by one
  useEffect(() => {
    if (shown >= msgs.length) return;
    const t = setTimeout(() => setShown((s) => s + 1), shown === 0 ? 1100 : 1500);
    return () => clearTimeout(t);
  }, [shown, msgs.length]);

  // after Accept: reply, then ring
  useEffect(() => {
    if (!accepted) return;
    const a = setTimeout(() => setFollowUp(true), 1800);
    const b = setTimeout(() => setScreen("call"), 3400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [accepted, setScreen]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [shown, accepted, followUp]);

  const typing = shown < msgs.length || (accepted && !followUp);

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate bg-charcoal/80 px-5 pb-3 pt-1 backdrop-blur">
        <Img src={CASE.inspector.image} alt={CASE.inspector.name} className="size-10 rounded-full" />
        <div>
          <p className="font-display text-lg font-bold leading-tight">{CASE.inspector.name}</p>
          <p className="font-mono text-[11px] uppercase tracking-widest text-fog">Detective Inspector</p>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        {msgs.slice(0, shown).map((m, i) => (
          <p key={i} className="max-w-[80%] animate-rise rounded-3xl rounded-bl-md bg-charcoal px-4 py-2.5">
            {m}
          </p>
        ))}
        {accepted && (
          <p className="ml-auto max-w-[80%] animate-rise rounded-3xl rounded-br-md bg-brass px-4 py-2.5 font-medium text-ink">
            Accept
          </p>
        )}
        {followUp && (
          <p className="max-w-[80%] animate-rise rounded-3xl rounded-bl-md bg-charcoal px-4 py-2.5">{FOLLOW_UP}</p>
        )}
        {typing && <TypingDots />}
        <div ref={end} />
      </div>

      <div className="px-5 pb-8 pt-2">
        {shown >= msgs.length && !accepted && (
          <button className={`${btnPrimary} w-full animate-rise`} onClick={() => setAccepted(true)}>
            Accept
          </button>
        )}
      </div>
    </>
  );
}
