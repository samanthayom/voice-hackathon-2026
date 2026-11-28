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
    <div className="stage">
      <div className="phone">
        <div className="notch" />
        <div className="status">
          <span>9:41</span>
          <span>●●● 5G</span>
        </div>
        <main className="screen">
          <p className="label">SCREEN · {screen}</p>
          <h1>{CASE.title}</h1>
          <p>{CASE.victim}</p>
          <button className="brass" onClick={() => setScreen(next)}>
            {screen === "start" ? "Start" : "Next →"}
          </button>
        </main>
      </div>
    </div>
  );
}
