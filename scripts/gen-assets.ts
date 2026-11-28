// One-off asset generator. Run: pnpm assets   (reads .env; skips files that already exist)
//   images -> public/img/*.png   (OpenAI gpt-image-1)
//   audio  -> public/audio/intro-<n>.mp3   (Inworld TTS, inspector voice)
import { access, mkdir, writeFile } from "node:fs/promises";
import { CASE } from "../src/case";

const { OPENAI_API_KEY, INWORLD_API_KEY } = process.env;
if (!OPENAI_API_KEY || !INWORLD_API_KEY) {
  console.error("Missing OPENAI_API_KEY / INWORLD_API_KEY (put them in .env)");
  process.exit(1);
}

// Keep in sync with DESIGN.md §7
const STYLE =
  "stylized 3D life-simulation video game character render, soft cinematic lighting, warm brass key light with cool blue rim light, modern London noir, rainy night, shallow depth of field, rich detail, dark moody background, no text, no watermark";

const portrait = (look: string) => `waist-up portrait of ${look}, facing camera, 4:5 framing, ${STYLE}`;
const evidence = (what: string) =>
  `${what} on a dark wooden evidence table, single overhead spotlight, evidence marker tent card, 3/4 top-down view, ${STYLE}`;

type Img = { file: string; prompt: string; size: "1024x1024" | "1024x1536" };
const images: Img[] = [
  { file: "inspector", prompt: portrait(CASE.inspector.look), size: "1024x1024" },
  ...CASE.suspects.map((s) => ({
    file: s.id,
    prompt: portrait(s.look ?? `${s.name}, ${s.role}`),
    size: "1024x1024" as const,
  })),
  ...CASE.evidence.map((e) => ({
    file: e.id,
    prompt: evidence(`${e.name}: ${e.description}`),
    size: "1024x1024" as const,
  })),
  {
    file: "bg",
    prompt: `moody empty startup demo-day stage backstage at night, rain on tall windows, neon glow, no people, ${STYLE}`,
    size: "1024x1536",
  },
];

const exists = (p: string) => access(p).then(() => true, () => false);

async function genImage({ file, prompt, size }: Img) {
  const path = `public/img/${file}.png`;
  if (await exists(path)) return console.log("skip", path);
  const r = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1", prompt, size, quality: "medium", n: 1 }),
  });
  if (!r.ok) return console.error("FAIL", path, (await r.text()).slice(0, 300));
  const { data } = (await r.json()) as { data: { b64_json: string }[] };
  await writeFile(path, Buffer.from(data[0].b64_json, "base64"));
  console.log("wrote", path);
}

async function genAudio(i: number, text: string) {
  const path = `public/audio/intro-${i}.mp3`;
  if (await exists(path)) return console.log("skip", path);
  const r = await fetch("https://api.inworld.ai/tts/v1/voice", {
    method: "POST",
    headers: { Authorization: `Basic ${INWORLD_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      voiceId: CASE.inspector.voice,
      modelId: "inworld-tts-2",
      audioConfig: { audioEncoding: "MP3" },
    }),
  });
  if (!r.ok) return console.error("FAIL", path, (await r.text()).slice(0, 300));
  const { audioContent } = (await r.json()) as { audioContent: string };
  await writeFile(path, Buffer.from(audioContent, "base64"));
  console.log("wrote", path);
}

await mkdir("public/img", { recursive: true });
await mkdir("public/audio", { recursive: true });

// audio first (fast), then images 3 at a time
await Promise.all(CASE.introCall.map((t, i) => genAudio(i, t)));
for (let i = 0; i < images.length; i += 3) await Promise.all(images.slice(i, i + 3).map(genImage));
console.log("done");
