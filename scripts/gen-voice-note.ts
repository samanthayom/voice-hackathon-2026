// Jason's Voice Note (evidence ev_03) via ElevenLabs TTS.
// Run: pnpm evidence:audio   (plain Node 22.6+, no deps; reads ELEVEN_LABS_API_KEY from .env; overwrites the mp3)
// Optional env: ELEVEN_LABS_VOICE_ID (Jason's voice), ELEVEN_LABS_MODEL (default eleven_v3)
import { mkdir, writeFile } from "node:fs/promises";

const { ELEVEN_LABS_API_KEY } = process.env;
if (!ELEVEN_LABS_API_KEY) {
  console.error("Missing ELEVEN_LABS_API_KEY (put it in .env)");
  process.exit(1);
}

const VOICE = process.env.ELEVEN_LABS_VOICE_ID || "pNInz6obpgDQGcFmaJgB"; // "Adam": deep, assertive male (premade)
const MODEL = process.env.ELEVEN_LABS_MODEL || "eleven_v3";

// Must match CASE.evidence ev_03 audio.src / transcript in src/case.ts (story bible §8).
const OUT = "public/audio/jason-voice-note.mp3";
const TRANSCRIPT =
  "Daniel. Daniel, listen to me. You tell the other investors, you post anything, you're finished in this town. You hear me? Finished. Nobody will ever touch VoxLoop again. Think very carefully, bro.";

// Story bible: Jason, angry, breathing hard, shaky. v3 reads [tags] as direction; v2 would speak them.
const text =
  MODEL === "eleven_v3"
    ? `[angry] [breathing heavily] Daniel. Daniel, listen to me. You tell the other investors, you post anything, you're finished in this town. [shouting] You hear me? Finished. [shaky] Nobody will ever touch VoxLoop again. [threatening, quieter] Think very carefully, bro.`
    : TRANSCRIPT;

const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": ELEVEN_LABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({
    text,
    model_id: MODEL,
    voice_settings: { stability: MODEL === "eleven_v3" ? 0.0 : 0.3, similarity_boost: 0.75, style: 0.6 },
  }),
});
if (!r.ok) {
  console.error("FAIL", r.status, (await r.text()).slice(0, 400));
  process.exit(1);
}
await mkdir("public/audio", { recursive: true });
await writeFile(OUT, Buffer.from(await r.arrayBuffer()));
console.log("wrote", OUT, `(voice ${VOICE}, model ${MODEL})`);
