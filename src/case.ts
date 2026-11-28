import type { Evidence, Suspect } from "./types";

// PLACEHOLDER CASE — replace with the user's script. Keep these exports/shapes.

export const INSPECTOR_VOICE = "Clive";
// undefined = Inworld's default router model. Measured on this account (Nov 2026): ~0.7s to first audio.
// openai/gpt-4o-mini works (~0.95s). openai/gpt-4.1-nano and explicit gemini-2.5-flash are NOT enabled on our plan.
export const SUSPECT_LLM: string | undefined = undefined;

const RULES =
  "Stay in character. Never reveal you are an AI. Answer in 1-3 short spoken sentences. Never confess outright unless confronted with decisive evidence.";

// Evidence copy follows story/story-bible.md §8 (source of truth) and story/game-assets.md §6.
// Images: output/imagegen/demo-day -> public/img/evidence via `pnpm evidence:img`.
// Voice note audio: ElevenLabs via `pnpm evidence:audio`.
// key_fact / points_to stay out of client data on purpose (never shown to the player).
const evidence: Evidence[] = [
  {
    id: "ev_01",
    name: "The Kaya Toast",
    type: "Physical",
    summary: "Found beside the victim in Pod 3.",
    description:
      "Half-eaten kaya toast, found in Pod 3 beside the victim. A sticky note says: “Daniel, fuel for tomorrow, the team”, with a drawing of a flexed arm. Written in block capitals, and the handwriting can't be identified.",
    note: {
      label: "Lab result",
      text: "A large amount of smooth peanut butter was stirred into the kaya. Not trace contamination. No chilli, lemongrass or satay spices, so it isn't satay sauce.",
    },
    image: "/img/evidence/kaya-toast.jpg",
  },
  {
    id: "ev_02",
    name: "The Satay Receipt",
    type: "Document",
    summary: "Paid on Jason Lim's corporate card.",
    description:
      "Lau Pa Sat, Thursday 9:15pm, paid by J. Lim's corporate card: 40 sticks of satay with extra peanut sauce.",
    note: { label: "Police note", text: "The leftover sauce was found in the pantry fridge." },
    attachments: [
      {
        kind: "receipt",
        shop: "Lau Pa Sat",
        when: "Thu 9:15pm",
        items: [
          { item: "Satay x40", price: "S$56.00" },
          { item: "Extra peanut sauce", price: "S$3.00" },
        ],
        total: "S$59.00",
        paidBy: "Banyan Peak Ventures (J. Lim)",
      },
    ],
    image: "/img/evidence/satay-receipt.jpg",
  },
  {
    id: "ev_03",
    name: "Jason's Voice Note",
    type: "Audio",
    summary: "Sent to Daniel at 10:40pm. Tap to play.",
    description:
      "Voice note from Jason Lim to the victim, Thursday 10:40pm. Recovered from Daniel's phone. The victim didn't reply.",
    audio: {
      src: "/audio/jason-voice-note.mp3",
      duration: "0:14",
      transcript:
        "Daniel. Daniel, listen to me. You tell the other investors, you post anything, you're finished in this town. You hear me? Finished. Nobody will ever touch VoxLoop again. Think very carefully, bro.",
    },
    image: "/img/evidence/jason-voice-note.jpg",
  },
  {
    id: "ev_04",
    name: "The Access Log",
    type: "Digital",
    summary: "Every door, every keycard, all night.",
    description:
      "LaunchLab's keycard log for every door, Thursday 9pm to Friday 7am, with a card payment from the 24-hour kopitiam downstairs.",
    note: {
      label: "Police note",
      text: "The floor was booked out to VoxLoop. No other entries all night until the cleaner at 7:02am. The side entrance logs entries only, not exits.",
    },
    attachments: [
      {
        kind: "log",
        title: "Access log · all doors · Thu 9pm to Fri 7am",
        columns: ["Time", "Name", "Door", "Dir"],
        rows: [
          ["10:02pm", "P. NAIR", "Main entrance", "OUT"],
          ["11:03pm", "J. LIM", "Main entrance", "OUT"],
          ["11:41pm", "P. NAIR", "Side entrance", "IN"],
        ],
      },
      {
        kind: "receipt",
        shop: "Kopitiam (ground floor)",
        when: "11:35pm",
        items: [{ item: "Kaya toast x1" }],
        paidBy: "Card ending 4417 · P. Nair",
        footnote: "The stall confirms it was the only kaya toast sold between 10pm and 1am.",
      },
    ],
    image: "/img/evidence/access-log.jpg",
  },
  {
    id: "ev_05",
    name: "The Email to the Lawyer",
    type: "Digital",
    summary: "Found on VoxLoop's shared demo laptop.",
    description:
      "Sent from VoxLoop's shared demo laptop, which both founders use for rehearsals. The email was left logged in.",
    attachments: [
      {
        kind: "email",
        from: "Daniel Koh",
        to: "Gerald Wong, Wong & Partners",
        sent: "Tuesday, 9:40pm",
        subject: "Priya — next steps",
        body: [
          "Gerald, as discussed, please proceed with removing Priya as co-founder on Monday, after Demo Day. Trigger the clawback on her unvested shares. The engine is stable now and we can hire to maintain it. Keep this between us until it's done.",
          "— D",
        ],
      },
    ],
    image: "/img/evidence/email-lawyer.jpg",
  },
];

const suspects: Suspect[] = [
  {
    id: "maya",
    name: "Maya Okafor",
    role: "Co-founder & CEO",
    image: "/img/maya.png",
    look: "a poised woman in her early 30s, sharp navy blazer, tired eyes, gold lanyard around her neck",
    voice: "Ashley",
    bio: "Built the company with the victim from day one.",
    openers: ["Where were you at 8:50?", "Tell me about your relationship with the victim."],
    prompt: `You are Maya Okafor, CEO of a startup at Demo Day. Your co-founder was just found dead backstage. You are INNOCENT but nervous: you argued with him about the term sheet earlier and you're hiding that. ${RULES}`,
  },
  {
    id: "daniel",
    name: "Daniel Reyes",
    role: "Rival founder",
    image: "/img/daniel.png",
    look: "a confident man in his mid-30s, charcoal turtleneck, stubble, too-calm smile, gold lanyard",
    voice: "Timothy",
    bio: "Pitching against the victim's company tonight.",
    openers: ["Why were you backstage?", "What do you know about the clicker?"],
    prompt: `You are Daniel Reyes, a rival founder at Demo Day. You are the KILLER: you struck the victim with the pitch clicker after he refused to back out of the deal. You lie smoothly, deflect to Maya, and only crack if shown the door log or the clicker. ${RULES}`,
  },
];

export const CASE = {
  title: "Demo Day",
  inspector: {
    name: "DI Hargreave",
    image: "/img/inspector.png",
    voice: INSPECTOR_VOICE,
    look: "a weathered British detective inspector in his late 50s, rumpled trench coat, grey stubble, sharp tired eyes",
  },
  victim: "Daniel Koh",
  introMessages: [
    "Detective. DI Hargreave here.",
    "A founder was found dead backstage at Demo Day an hour ago.",
    "I need a sharp mind on this. Can I count on you?",
  ],
  introCall: [
    "Thank you for taking this. The victim is Alex Moreau, found backstage minutes before the final pitch.",
    "Two people were seen near the scene. I'm sending you the evidence now. Interview the suspects, then call me with your conclusion.",
  ],
  evidence,
  suspects,
};
