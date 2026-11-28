import { useAtom } from "jotai";
import { CASE } from "./case";
import { screenAtom } from "./state";
import type { Screen } from "./types";

// Scaffold: every screen is a stub with a Next button. Real screens go in src/screens/.
const ORDER: Screen[] = ["start", "lock", "messages", "call", "hub", "interview", "report", "verdict"];

export default function App() {
  const [screen, setScreen] = useAtom(screenAtom);
  const next = ORDER[(ORDER.indexOf(screen) + 1) % ORDER.length];

  return (
    <div className="grid min-h-full place-items-center p-4 max-sm:p-0">
      <div className="relative flex h-[844px] max-h-[calc(100vh-2rem)] w-[390px] flex-col overflow-hidden rounded-[48px] border-10 border-black bg-night shadow-[0_0_0_2px_var(--color-slate),0_40px_120px_rgba(0,0,0,.7)] max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:rounded-none max-sm:border-0">
        <div className="absolute left-1/2 top-0 z-10 h-7 w-30 -translate-x-1/2 rounded-b-2xl bg-black max-sm:hidden" />
        <div className="z-10 flex justify-between px-7 pt-2.5 text-[13px] font-semibold">
          <span>9:41</span>
          <span>●●● 5G</span>
        </div>
        <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_oklab,var(--color-slate)_40%,transparent),var(--color-night)_70%)] p-6 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-brass">Screen · {screen}</p>
          <h1 className="font-display text-4xl font-bold leading-tight">{CASE.title}</h1>
          <p className="text-fog">{CASE.victim}</p>
          <button
            className="h-14 rounded-full bg-brass px-8 text-base font-semibold text-ink shadow-[0_0_24px_rgba(201,162,39,.35)] transition active:scale-[.97]"
            onClick={() => setScreen(next)}
          >
            {screen === "start" ? "Start" : "Next →"}
          </button>
        </main>
      </div>
    </div>
  );
}
