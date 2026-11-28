import { useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import { INSPECTOR, INTRO_CHAT } from "../inspector";
import { screenAtom } from "../state";
import { Backdrop, Img } from "../ui";

export default function Lock() {
  const setScreen = useSetAtom(screenAtom);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <Backdrop dim={0.5} />
      <div className="relative flex flex-1 flex-col items-center px-5">
        <p className="mt-6 text-sm text-fog">
          {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h2 className="font-display text-8xl font-semibold leading-none">9:41</h2>
        {show && (
          <button
            onClick={() => setScreen("messages")}
            className="mb-4 mt-auto flex w-full animate-rise items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-left backdrop-blur-xl"
          >
            <Img src={INSPECTOR.image} alt={INSPECTOR.name} className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[11px] uppercase tracking-widest text-brass">{INSPECTOR.name}</span>
                <span className="text-xs text-fog">now</span>
              </div>
              <p className="mt-1 truncate">{INTRO_CHAT.messages[0]}</p>
            </div>
          </button>
        )}
        <p className="mb-8 mt-3 font-mono text-[11px] uppercase tracking-widest text-fog">
          {show ? "Tap to open" : " "}
        </p>
      </div>
    </>
  );
}
