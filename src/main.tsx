import { createRoot } from "react-dom/client";
import { resetCalls } from "./api";
import App from "./App";
import "./styles.css";

// Demo recovery: open the app with ?reset to get both suspect calls back.
const url = new URL(location.href);
if (url.searchParams.has("reset")) {
  void resetCalls().catch(() => {});
  url.searchParams.delete("reset");
  history.replaceState(null, "", url);
}

createRoot(document.getElementById("root")!).render(<App />);
