import { useSetAtom } from "jotai";
import { unlockAudio } from "../audio";
import { CASE } from "../case";
import { screenAtom } from "../state";
import { Backdrop, btnPrimary, label } from "../ui";

export default function Start() {
  const setScreen = useSetAtom(screenAtom);
  return (
    <>
      <Backdrop dim={0.35} />
      <div className="relative flex flex-1 flex-col justify-between px-6 pb-10 text-center">
        <div className="mt-20">
          <p className={label}>A voice-driven mystery</p>
          <h1 className="mt-5 font-display text-6xl font-extrabold leading-[0.95] tracking-tight">
            {CASE.title.split(" ").slice(0, -1).join(" ")}
            <span className="block text-brass">{CASE.title.split(" ").slice(-1)}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[26ch] text-fog">
            A founder is dead backstage. Interrogate the suspects — out loud.
          </p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <button
            className={`${btnPrimary} w-full`}
            onClick={() => {
              unlockAudio();
              setScreen("lock");
            }}
          >
            Start
          </button>
          <p className="font-mono text-[11px] uppercase tracking-widest text-fog">Headphones recommended · Mic required</p>
        </div>
      </div>
    </>
  );
}
