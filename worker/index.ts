import { CASE } from "../src/case.js";
import { SOLUTION } from "../src/solution.js";
import { callsCookie, clearCookie, readCalls } from "./calls.js";
import { elevenReport, elevenTts } from "./eleven.js";

interface Env {
  /** Standard key: TTS and STT. */
  INWORLD_API_KEY: string;
  /** Realtime-only key: voice-to-voice (browser Realtime session tokens). */
  INWORLD_API_KEY_REALTIME?: string;
  OPENAI_API_KEY: string;
  ELEVEN_LABS_API_KEY: string;
}

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...headers } });

const inworld = (env: Env, url: string, body: unknown, key = env.INWORLD_API_KEY) =>
  fetch(url, {
    method: "POST",
    headers: { Authorization: `Basic ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const isHttps = (req: Request) => new URL(req.url).protocol === "https:";

/** One call per suspect: refuse a second token, record the call only once a token is minted. */
async function token(env: Env, req: Request) {
  const key = env.INWORLD_API_KEY_REALTIME;
  if (!key) return json({ error: "token: INWORLD_API_KEY_REALTIME is not set" }, 500);
  const { suspectId } = (await req.json().catch(() => ({}))) as { suspectId?: string };
  const suspect = CASE.suspects.find((s) => s.id === suspectId);
  if (!suspect) return json({ error: "Unknown suspect" }, 400);
  const called = await readCalls(req.headers.get("cookie"), key);
  if (called.includes(suspect.id)) return json({ error: `You've already called ${suspect.name}.` }, 409);
  const r = await inworld(env, "https://api.inworld.ai/v1/sessionTokens/token:generate", {}, key);
  if (!r.ok) return json({ error: `token: ${await r.text()}` }, 502);
  const { token } = (await r.json()) as { token: string };
  const cookie = await callsCookie([...called, suspect.id], key, isHttps(req));
  return json({ token }, 200, { "set-cookie": cookie });
}

async function calls(env: Env, req: Request) {
  const key = env.INWORLD_API_KEY_REALTIME;
  return json({ called: key ? await readCalls(req.headers.get("cookie"), key) : [] });
}

async function tts(env: Env, req: Request) {
  const { text, voiceId } = (await req.json()) as { text: string; voiceId: string };
  const r = await inworld(env, "https://api.inworld.ai/tts/v1/voice", {
    text,
    voiceId,
    modelId: "inworld-tts-2",
    audioConfig: { audioEncoding: "MP3" },
  });
  if (!r.ok) return json({ error: `tts: ${await r.text()}` }, 502);
  const { audioContent } = (await r.json()) as { audioContent: string };
  return json({ audioContent });
}

const JUDGE_PROMPT = `You are the case judge for a murder mystery. Compare the detective's spoken report to the true solution.
Score 1 point each for who, weapon, how, why. Be lenient on wording, strict on facts.
solved = who is correct AND (weapon OR how is correct).
Return ONLY JSON: {"solved":boolean,"score":number,"breakdown":{"who":{"correct":boolean,"note":string},"weapon":{...},"how":{...},"why":{...}},"debrief":string}
"debrief" is 2-3 sentences spoken in character by the gruff British inspector reacting to the result. Do not leak details the detective got wrong beyond a hint.`;

async function judge(env: Env, req: Request) {
  const body = (await req.json()) as { wavBase64?: string; text?: string };
  let transcript = body.text?.trim() ?? "";

  if (!transcript && body.wavBase64) {
    const r = await inworld(env, "https://api.inworld.ai/stt/v1/transcribe", {
      transcribeConfig: { modelId: "inworld/inworld-stt-1", audioEncoding: "AUTO_DETECT" },
      audioData: { content: body.wavBase64 },
    });
    if (!r.ok) return json({ error: `stt: ${await r.text()}` }, 502);
    const data = (await r.json()) as { transcription?: { transcript?: string } };
    transcript = data.transcription?.transcript?.trim() ?? "";
  }
  if (!transcript) return json({ error: "I didn't catch that, detective. Try again." }, 422);

  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: JUDGE_PROMPT },
        {
          role: "user",
          content: `TRUE SOLUTION:\n${JSON.stringify(SOLUTION)}\n\nDETECTIVE'S REPORT:\n${transcript}`,
        },
      ],
    }),
  });
  if (!r.ok) return json({ error: `judge: ${await r.text()}` }, 502);
  const data = (await r.json()) as { choices: { message: { content: string } }[] };
  return json({ ...JSON.parse(data.choices[0].message.content), transcript });
}

export default {
  /** `pathname` lets the Vercel entry (api/index.ts) pass the original path after its rewrite. */
  async fetch(req: Request, env: Env, pathname = new URL(req.url).pathname): Promise<Response> {
    try {
      if (pathname === "/api/health")
        return json({
          ok: true,
          // booleans only, never the values
          keys: { inworld: !!env.INWORLD_API_KEY, inworldRealtime: !!env.INWORLD_API_KEY_REALTIME, openai: !!env.OPENAI_API_KEY },
          eleven: !!env.ELEVEN_LABS_API_KEY,
        });
      if (pathname === "/api/calls") return await calls(env, req);
      if (req.method === "POST") {
        if (pathname === "/api/token") return await token(env, req);
        if (pathname === "/api/reset") return json({ ok: true }, 200, { "set-cookie": clearCookie(isHttps(req)) });
        if (pathname === "/api/tts") return await tts(env, req);
        if (pathname === "/api/judge") return await judge(env, req);
        if (pathname === "/api/eleven/tts") return await elevenTts(env, req);
        if (pathname === "/api/eleven/report") return await elevenReport(env, req);
      }
    } catch (e) {
      return json({ error: String(e) }, 500);
    }
    return json({ error: "not found" }, 404);
  },
};
