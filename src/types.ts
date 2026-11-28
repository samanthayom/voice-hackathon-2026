export type EvidenceType = "Physical" | "Document" | "Digital" | "Audio";

/** Readable copy of what's in the photo, rendered under it in the detail sheet. */
export type Attachment =
  | {
      kind: "receipt";
      shop: string;
      when: string;
      items: { item: string; price?: string }[];
      total?: string;
      paidBy: string;
      footnote?: string;
    }
  | {
      kind: "log";
      title: string;
      columns: string[];
      rows: string[][];
    }
  | {
      kind: "email";
      from: string;
      to: string;
      sent: string;
      subject: string;
      body: string[];
    };

export type Evidence = {
  id: string;
  /** Exact evidence name from the story bible, e.g. "The Kaya Toast" */
  name: string;
  type: EvidenceType;
  /** One line for the card thumbnail */
  summary: string;
  /** Full card text shown to the player */
  description: string;
  /** Police / lab note shown under the description */
  note?: { label: string; text: string };
  attachments?: Attachment[];
  image: string;
  /** Audio evidence only */
  audio?: { src: string; duration: string; transcript: string };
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
