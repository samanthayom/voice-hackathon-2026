// Inspector voice tooling (ElevenLabs). Needs ELEVEN_LABS_API_KEY (pnpm script loads .dev.vars).
//   pnpm inspector-audio search <term>            list community-library voices matching <term>
//   pnpm inspector-audio add <ownerId> <voiceId>  add a library voice to the account
//   pnpm inspector-audio samples <voiceId...>     render one test line per voice -> _samples/
//   pnpm inspector-audio render [--force]         render every fixed line -> public/audio/inspector/
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { AUDIO_LINES } from "../src/inspector";
import { INSPECTOR_VOICE_ID, MODEL_RENDER } from "../worker/eleven";

const key = process.env.ELEVEN_LABS_API_KEY;
if (!key) throw new Error("ELEVEN_LABS_API_KEY missing: run `cp .env .dev.vars` first");
const API = "https://api.elevenlabs.io";
const OUT = "public/audio/inspector";
const [cmd = "render", ...args] = process.argv.slice(2);

async function render(voiceId: string, text: string, path: string) {
  const r = await fetch(`${API}/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key!, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL_RENDER }),
  });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  await writeFile(path, Buffer.from(await r.arrayBuffer()));
  console.log("wrote", path);
}

if (cmd === "search") {
  const q = new URLSearchParams({ search: args.join(" "), gender: "male", page_size: "30" });
  const r = await fetch(`${API}/v1/shared-voices?${q}`, { headers: { "xi-api-key": key } });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  const { voices = [] } = (await r.json()) as { voices?: Record<string, string>[] };
  for (const v of voices)
    console.log(
      [v.voice_id, v.public_owner_id, v.name, v.accent, v.age, (v.descriptive ?? "") + " " + (v.description ?? "").slice(0, 90)].join(" | "),
    );
  console.log(`${voices.length} voices. Columns: voiceId | ownerId | name | accent | age | description`);
} else if (cmd === "add") {
  const [owner, voice] = args;
  const r = await fetch(`${API}/v1/voices/add/${owner}/${voice}`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ new_name: `Inspector candidate ${voice.slice(0, 4)}` }),
  });
  console.log(r.status, await r.text());
} else if (cmd === "samples") {
  await mkdir(`${OUT}/_samples`, { recursive: true });
  const text = `${AUDIO_LINES["briefing-1"]} ${AUDIO_LINES["briefing-2"].split(". ").slice(0, 2).join(". ")}.`;
  for (const id of args) await render(id, text, `${OUT}/_samples/${id}.mp3`).catch((e) => console.error(String(e)));
} else {
  await mkdir(OUT, { recursive: true });
  const force = args.includes("--force");
  for (const [name, text] of Object.entries(AUDIO_LINES)) {
    const path = `${OUT}/${name}.mp3`;
    if (!force && existsSync(path)) continue;
    await render(INSPECTOR_VOICE_ID, text, path);
  }
}
