import type { Solution } from "./types";

// SERVER ONLY — imported by worker/index.ts (legacy Inworld judge). Never import this from client code,
// or the answer ships to every player's browser. The live judge's answer key is in worker/eleven.ts.
export const SOLUTION: Solution = {
  who: "Priya Nair",
  weapon: "Peanut butter stirred into the kaya on a kaya toast",
  how: "Hid Daniel's EpiPen, pretended to go home, then came back with the peanut-laced kaya toast and left it for his midnight supper",
  why: "Daniel was about to remove her as co-founder and claw back her unvested shares",
};
