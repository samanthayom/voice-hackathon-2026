import type { Evidence, Suspect } from "./types";

// PLACEHOLDER CASE — replace with the user's script. Keep these exports/shapes.

export const INSPECTOR_VOICE = "Clive";
// undefined = Inworld's default router model. Measured on this account (Nov 2026): ~0.7s to first audio.
// openai/gpt-4o-mini works (~0.95s). openai/gpt-4.1-nano and explicit gemini-2.5-flash are NOT enabled on our plan.
export const SUSPECT_LLM: string | undefined = undefined;

const RULES =
  "Stay in character. Never reveal you are an AI. Answer in 1-3 short spoken sentences. Never confess outright unless confronted with decisive evidence.";

const evidence: Evidence[] = [
  {
    id: "lanyard",
    name: "Torn Speaker Lanyard",
    description: "A VIP speaker lanyard, snapped and stained, found beside the body.",
    context: "Only the three finalists were issued gold lanyards.",
    image: "/img/lanyard.png",
  },
  {
    id: "usb",
    name: "Cracked Pitch Clicker",
    description: "A presentation clicker with a cracked casing and dried blood on one end.",
    context: "Registered to Maya Okafor's pitch deck.",
    image: "/img/clicker.png",
  },
  {
    id: "note",
    name: "Crumpled Term Sheet",
    description: "A term sheet with the victim's signature scratched out.",
    context: "The investment would have ended Daniel's equity stake.",
    image: "/img/termsheet.png",
  },
  {
    id: "badge",
    name: "Backstage Door Log",
    description: "A door log showing a badge swipe at 8:52 PM, eight minutes before the body was found.",
    context: "Badge ID belongs to a finalist.",
    image: "/img/doorlog.png",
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
  title: "Demo Day Murder",
  inspector: {
    name: "DI Hargreave",
    image: "/img/inspector.png",
    voice: INSPECTOR_VOICE,
    look: "a weathered British detective inspector in his late 50s, rumpled trench coat, grey stubble, sharp tired eyes",
  },
  victim: "Alex Moreau, Founder",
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
