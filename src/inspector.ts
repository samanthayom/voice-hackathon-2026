// Everything Inspector Daryl Tan says or types lives here, copied from story/game-assets.md
// (§1 chat copy, §2 briefing, §3 closing lines). The story bible wins on facts.
// Safe to import from client code only; the judge answer key lives in worker/eleven.ts.
import { atom } from "jotai";

export const INSPECTOR = {
  name: "Insp. Daryl Tan",
  subtitle: "Singapore Police Force",
  image: "/inspector/portrait.png",
};

export const START = {
  kicker: "A voice-driven mystery",
  title: ["Demo", "Day"],
  tagline: "A founder is dead. Demo Day is in 14 hours. Someone's lying.",
  button: "Start",
};

export const INTRO_CHAT = {
  messages: [
    "Hey Sam, I've got another case that I need you on right now.",
    "Startup founder. Found dead at one-north this morning. It's messy.",
  ],
  accept: "Accept case",
  wait: "Can it wait?",
  acceptReply: "Okay, sweet. I'm calling you right now.",
  waitReply: "It cannot wait lah. Calling you now.",
  pickUp: "Sam. Pick up.",
};

/** §2 briefing, one entry per paragraph (one mp3 + one caption each). */
export const BRIEFING = [
  "Sam. Thanks for picking up.",
  "Okay, here's what we've got. Daniel Koh, thirty-four, CEO of a voice AI startup called VoxLoop. The cleaner found him at seven this morning in a meeting pod at LaunchLab, the co-working space at one-north. He died around a quarter past midnight.",
  "Cause of death: anaphylactic shock. Daniel had a severe peanut allergy. Everyone knew. He always carried an EpiPen in the front pocket of his backpack. But when we found him, the backpack was turned upside down, and the EpiPen was gone.",
  "And his backpack was with him in that pod all night. The only time he left it was to take a shower, around nine-thirty.",
  "Today is supposed to be Demo Day. VoxLoop was meant to pitch at two o'clock, in front of three hundred investors. So, very bad timing. Or very good timing, depending on who you are.",
  "Two people were with him last night. Priya Nair, his co-founder. And Jason Lim, his lead investor. Both say they left before he died.",
  "I'm sending you the case file now. Read it properly. You get one call with each of them. Use what's in that file. Don't just ask nicely.",
  "When you're done, call me back and tell me who did it, what they used, how they did it, and why.",
  "And Sam, please. No pitch decks.",
];

/** §1.4 messages after the briefing. */
export const POST_BRIEFING = [
  "Case file's unlocked. Five pieces of evidence. Read them properly before you call anyone.",
  "You get ONE call with Priya and ONE call with Jason. Don't waste it.",
  "Tip: don't just ask nicely. Hit them with the facts. People talk when they're cornered.",
  "When you're ready, hit \"Complete investigation\" and call me back.",
];
export const OPEN_CASE_FILE = "Open case file";

/** §3.1, plays when the report call opens. */
export const REPORT_ASK =
  "Okay, Sam. Talk to me. Who killed Daniel Koh? What did they use? How did they pull it off? And why? Take your time. Tell me everything.";

/** §3.2, one is picked at random while the judge scores the report. */
export const HOLDING = [
  "Okay. Give me a second, let me check that against what we've got.",
  "Hmm. Hold on, I'm looking at the file.",
  "Right. Let me see if that holds up.",
];

export type VerdictType = "correct" | "partial" | "wrong_suspect" | "accident_or_none" | "no_answer";

/** §3.3 fixed fallbacks, used when live speech or the judge's reply is unavailable.
 *  `partial` drops the "[missed points]" slot because it can't be pre-rendered. */
export const FALLBACK_VERDICT: Record<VerdictType, string> = {
  correct:
    "Not bad, Sam. You should do this instead of startups lah. It was Priya. She hid his EpiPen while he showered, then pretended to go home. She came back in a taxi with kaya toast she'd laced with peanut butter, and left it for his midnight supper with a cute little note from \"the team\". All because he was about to kick her out of the company she built. And it gets better. We found his EpiPen buried in the e-waste bin. The collection was delayed this week, lucky for us. There was a jar of peanut butter in her desk drawer, and she doesn't even eat peanut butter. Case closed.",
  partial:
    "You got the right person, Sam. Priya did it. But your story's got holes. Right name, though. That's what counts.",
  wrong_suspect:
    "Congratulations, Sam. You've just disrupted an innocent man's life. Jason's a liar, sure. He pulled his money and threatened Daniel. But he was home in Sentosa Cove before that kaya toast was even bought. The person who came back at eleven forty-one is still walking free. It was Priya.",
  accident_or_none:
    "An accident? Sam. Someone hid his EpiPen and left him peanut butter with a cute little note. That's not an accident lah. It was Priya.",
  no_answer: "Sam, I need a name. You didn't give me one. Case stays open, and that's on both of us.",
};

/** §1.6 */
export const verdictChat = (pass: boolean, total: number) => [
  pass ? "Case closed. Good work, Sam." : "Case closed. Not the way I wanted.",
  `Score: ${total}/100`,
];

/** Every fixed line that gets pre-rendered by scripts/gen-inspector-audio.ts, keyed by file name. */
export const AUDIO_LINES: Record<string, string> = {
  ...Object.fromEntries(BRIEFING.map((t, i) => [`briefing-${i + 1}`, t])),
  "report-ask": REPORT_ASK,
  ...Object.fromEntries(HOLDING.map((t, i) => [`hold-${i + 1}`, t])),
  ...Object.fromEntries(Object.entries(FALLBACK_VERDICT).map(([k, t]) => [`verdict-${k}`, t])),
};

// ---- judge result (story/game-assets.md §5 output + transcript) ----
export type Part = { score: number; player_said: string; reason: string };
export type JudgeResult = {
  who: Part;
  weapon: Part;
  how: Part;
  why: Part;
  total: number;
  pass: boolean;
  verdict_type: VerdictType;
  missed_points: string[];
  inspector_reply: string;
  transcript: string;
};
export const PART_MAX = { who: 40, weapon: 20, how: 20, why: 20 } as const;

// ---- state owned by the start/end sections ----
/** Which chat the Messages screen shows. */
export const chatPhaseAtom = atom<"intro" | "declined" | "post-briefing">("intro");
export const reportAtom = atom<JudgeResult | null>(null);
