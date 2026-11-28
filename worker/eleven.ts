// ElevenLabs inspector voice + report speech-to-text + 100-point judge.
// Imported by worker/index.ts (routes) and scripts/gen-inspector-audio.ts (constants only).
import type { JudgeResult, VerdictType } from "../src/inspector";

/** Chosen by ear from the candidates in public/audio/inspector/_samples. */
export const INSPECTOR_VOICE_ID = "cPLmhyVEcQzxTc4mWeJR";
export const MODEL_RENDER = "eleven_v4"; // best quality, pre-rendered lines
export const MODEL_LIVE = "eleven_v4_turbo"; // ~100 ms, live verdict

interface Env {
  ELEVEN_LABS_API_KEY: string;
  OPENAI_API_KEY: string;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

// story/game-assets.md §5, verbatim. Only {{PLAYER_REPORT}} is substituted.
export const JUDGE_PROMPT = `You are the judge for a murder mystery game. A player called "Sam" has given a spoken report on who committed the murder. Never assume Sam's gender. The report was converted from speech to text, so expect transcription errors, filler words and misheard names (for example "Pria", "Prya", "Bria" for Priya, or "kaya" as "kya"). Judge the MEANING, not the wording.

## THE CORRECT ANSWER
- WHO: Priya Nair, the co-founder and CTO.
- WEAPON: Peanut butter stirred into the kaya on a kaya toast. The victim, Daniel Koh, had a severe peanut allergy.
- HOW: (a) She hid or removed his EpiPen from his backpack (around 9:30pm, while he showered). (b) She pretended to go home, came back (11:41pm, side entrance), and left the peanut-laced kaya toast for his midnight supper with a note from "the team".
- WHY: Daniel was about to remove her as co-founder after Demo Day and claw back her unvested shares, although she built the product.

## RED HERRINGS (these earn no points)
- Jason Lim (the investor) is innocent. He pulled his funding and sent an angry voice note, but he left at 11:03pm, before the toast was bought.
- Satay or satay sauce is NOT the weapon. The lab ruled it out.
- It was not an accident.

## SCORING
WHO (40 points)
- 40: Clearly names Priya as the killer.
- 0: Names Jason, no one, "accident", several people without committing, or Priya only as an accomplice of Jason.

WEAPON (20 points)
- 20: Peanut or peanut butter hidden in the kaya toast or his supper or food.
- 10: Peanut or allergy given as the cause, but without the toast or food, or with the wrong food (not satay).
- 0: Satay or satay sauce, poison, anything else, or nothing.

HOW (20 points)
- 10: Mentions the EpiPen being hidden, taken or removed.
- 10: Mentions that she came back after pretending to leave, OR that she left the spiked toast for him to eat.
- (Add both, up to 20.)

WHY (20 points)
- 20: He was removing her as co-founder, taking her shares or equity, or cutting her out of the company.
- 10: A vague but related motive: jealousy, credit for her work, a power struggle or business dispute with Daniel.
- 0: A wrong motive (for example money from Jason, funding) or none.

Score each element independently, even if WHO is wrong.
TOTAL = WHO + WEAPON + HOW + WHY (0 to 100).
PASS = TOTAL is 70 or more AND WHO is 40.

## VERDICT TYPE (pick one)
- "correct": PASS.
- "partial": WHO is 40 but TOTAL is under 70.
- "wrong_suspect": Names Jason (or someone other than Priya) as the killer.
- "accident_or_none": Says it was an accident or nobody did it.
- "no_answer": The report doesn't name anyone or is empty or unintelligible.

## INSPECTOR REPLY
Write "inspector_reply": what Inspector Daryl Tan says to Sam, to be read aloud by text-to-speech.
- Voice: male, crisp, dry, a bit sarcastic about startups, fair. A light "lah" at most once. Easy to understand.
- Address Sam by name. Never use gendered words for Sam.
- 50 to 90 words. Plain spoken English. No emojis, symbols, lists or numbers written as digits (write "eleven forty-one", not "11:41").
- correct: Praise Sam briefly ("Not bad, Sam. You should do this instead of startups lah."). Confirm the solution in one or two sentences. Then reveal: "We found his EpiPen buried in the e-waste bin, and a jar of peanut butter in her desk drawer. She doesn't even eat peanut butter."
- partial: Confirm Priya is right, then briefly tell Sam what they missed.
- wrong_suspect: "Congratulations, Sam. You've just disrupted an innocent man's life." Explain that Jason left before the kaya toast was bought, and reveal it was Priya.
- accident_or_none: Explain that someone hid the EpiPen and left the peanut toast on purpose, so it wasn't an accident. Reveal it was Priya.
- no_answer: Tell Sam you need a name, and say the case stays open.

## OUTPUT
Return ONLY valid JSON, with no other text:
{
  "who": { "score": 0, "player_said": "", "reason": "" },
  "weapon": { "score": 0, "player_said": "", "reason": "" },
  "how": { "score": 0, "player_said": "", "reason": "" },
  "why": { "score": 0, "player_said": "", "reason": "" },
  "total": 0,
  "pass": false,
  "verdict_type": "correct | partial | wrong_suspect | accident_or_none | no_answer",
  "missed_points": ["short phrases describing what the player missed"],
  "inspector_reply": ""
}

## PLAYER REPORT
{{PLAYER_REPORT}}`;

const MAX = { who: 40, weapon: 20, how: 20, why: 20 } as const;
const PARTS = ["who", "weapon", "how", "why"] as const;
const VERDICT_TYPES: VerdictType[] = ["correct", "partial", "wrong_suspect", "accident_or_none", "no_answer"];
const clamp = (n: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(n)) || 0));

/** Don't trust the model's arithmetic: clamp parts, recompute total and pass, keep verdict_type consistent. */
function normalise(raw: Record<string, any>, transcript: string): JudgeResult {
  const out: any = { transcript };
  for (const k of PARTS) {
    const p = raw[k] ?? {};
    out[k] = { score: clamp(p.score, MAX[k]), player_said: String(p.player_said ?? ""), reason: String(p.reason ?? "") };
  }
  out.total = PARTS.reduce((n, k) => n + out[k].score, 0);
  out.pass = out.total >= 70 && out.who.score === 40;
  let vt = String(raw.verdict_type) as VerdictType;
  if (!VERDICT_TYPES.includes(vt)) vt = "no_answer";
  if (out.pass) vt = "correct";
  else if (out.who.score === 40) vt = "partial";
  else if (vt === "correct" || vt === "partial") vt = "wrong_suspect";
  out.verdict_type = vt;
  out.missed_points = Array.isArray(raw.missed_points) ? raw.missed_points.map(String) : [];
  out.inspector_reply = String(raw.inspector_reply ?? "");
  return out;
}

const synth = (apiKey: string, text: string, model: string) =>
  fetch(`https://api.elevenlabs.io/v1/text-to-speech/${INSPECTOR_VOICE_ID}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: model }),
  });

export async function elevenTts(env: Env, req: Request): Promise<Response> {
  const { text } = (await req.json()) as { text?: string };
  if (!text?.trim() || text.length > 2000) return json({ error: "bad text" }, 400);
  const r = await synth(env.ELEVEN_LABS_API_KEY, text, MODEL_LIVE);
  if (!r.ok) return json({ error: `tts: ${await r.text()}` }, 502);
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}

/** Multipart `file` (recorded audio → Scribe) or JSON `{text}` (typed report) → judged result. */
export async function elevenReport(env: Env, req: Request): Promise<Response> {
  let transcript = "";
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const file = (await req.formData()).get("file");
    if (!file || typeof file === "string") return json({ error: "no audio" }, 400);
    const fd = new FormData();
    fd.append("model_id", "scribe_v3");
    // Without this, Scribe auto-detects the language and noisy or accented clips often come back as Tamil etc.
    fd.append("language_code", "en");
    // Keep "(background noise)"-style tags out of the transcript the judge reads.
    fd.append("tag_audio_events", "false");
    fd.append("file", file, file.name || "report.webm");
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: { "xi-api-key": env.ELEVEN_LABS_API_KEY },
      body: fd,
    });
    if (!r.ok) return json({ error: `stt: ${await r.text()}` }, 502);
    transcript = ((await r.json()) as { text?: string }).text?.trim() ?? "";
  } else {
    transcript = ((await req.json()) as { text?: string }).text?.trim() ?? "";
  }
  if (!transcript) return json({ error: "I didn't catch that, Sam. Try again." }, 422);

  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: JUDGE_PROMPT.replace("{{PLAYER_REPORT}}", () => transcript) }],
    }),
  });
  if (!r.ok) return json({ error: `judge: ${await r.text()}` }, 502);
  const data = (await r.json()) as { choices: { message: { content: string } }[] };
  try {
    return json(normalise(JSON.parse(data.choices[0].message.content), transcript));
  } catch {
    return json({ error: "judge: unreadable reply" }, 502);
  }
}
