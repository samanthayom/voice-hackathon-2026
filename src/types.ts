export type Evidence = {
  id: string;
  name: string;
  description: string;
  context: string;
  image: string;
};

export type Suspect = {
  id: string;
  name: string;
  role: string;
  image: string;
  /** Appearance, used only by scripts/gen-assets.ts for the portrait prompt */
  look?: string;
  /** Inworld voice name */
  voice: string;
  bio: string;
  /** Quote shown on the suspect card */
  oneLiner: string;
  /** First line spoken, verbatim, when the call connects */
  greeting: string;
  /** Hidden system note sent with 30 seconds left on the call */
  lastCallHint: string;
  /** Hidden system prompt for the Realtime session */
  prompt: string;
};

export type Solution = {
  who: string;
  weapon: string;
  how: string;
  why: string;
};

export type Breakdown = Record<keyof Solution, { correct: boolean; note: string }>;

export type Verdict = {
  transcript: string;
  solved: boolean;
  score: number;
  breakdown: Breakdown;
  debrief: string;
};

export type Screen =
  | "start"
  | "lock"
  | "messages"
  | "call"
  | "hub"
  | "interview"
  | "report"
  | "verdict";
