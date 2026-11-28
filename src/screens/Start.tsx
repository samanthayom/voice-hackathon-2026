import { useSetAtom } from "jotai";
import { unlockAudio } from "../audio";
import { START } from "../inspector";
import { screenAtom } from "../state";
import { Backdrop, btnPrimary, label } from "../ui";

export default function Start() {
  const setScreen = useSetAtom(screenAtom);
  return (
    <>
      <Backdrop dim={0.35} />
      <div className="relative flex flex-1 flex-col justify-between px-6 pb-10 text-center">
        <div className="mt-20">
          <p className={label}>{START.kicker}</p>
          <h1 className="mt-5 font-display text-6xl font-extrabold uppercase leading-[0.95] tracking-tight">
            {START.title[0]}
            <span className="block text-brass">{START.title[1]}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[26ch] text-fog">{START.tagline}</p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <button
            className={`${btnPrimary} w-full`}
            onClick={() => {
              unlockAudio();
              setScreen("lock");
            }}
          >
            {START.button}
          </button>
          <p className="font-mono text-[11px] uppercase tracking-widest text-fog">Headphones recommended · Mic required</p>
        </div>
      </div>
    </>
  );
}
