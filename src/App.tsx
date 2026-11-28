import { useAtomValue } from "jotai";
import type { ReactNode } from "react";
import Call from "./screens/Call";
import Hub from "./screens/Hub";
import Interview from "./screens/Interview";
import Lock from "./screens/Lock";
import Messages from "./screens/Messages";
import Report from "./screens/Report";
import Start from "./screens/Start";
import Verdict from "./screens/Verdict";
import { screenAtom } from "./state";
import type { Screen } from "./types";
import { Phone } from "./ui";

const SCREENS: Record<Screen, () => ReactNode> = {
  start: Start,
  lock: Lock,
  messages: Messages,
  call: Call,
  hub: Hub,
  interview: Interview,
  report: Report,
  verdict: Verdict,
};

export default function App() {
  const screen = useAtomValue(screenAtom);
  const Current = SCREENS[screen];
  return (
    <Phone>
      <div key={screen} className="relative flex min-h-0 flex-1 animate-rise flex-col pt-11">
        <Current />
      </div>
    </Phone>
  );
}
