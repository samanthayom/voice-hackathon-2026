import type { Solution } from "./types";

// SERVER ONLY — imported by worker/index.ts (the judge). Never import this from client code,
// or the answer ships to every player's browser. Replace with the real script's solution.
export const SOLUTION: Solution = {
  who: "Daniel Reyes",
  weapon: "The cracked pitch clicker",
  how: "Struck the victim backstage at about 8:52 PM after swiping in with a finalist badge",
  why: "The victim refused to withdraw from a deal that would have wiped out Daniel's stake",
};
