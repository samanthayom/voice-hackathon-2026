// Run with: pnpm test   (node:test via tsx, no extra dependencies)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, test } from "node:test";
import * as eleven from "../worker/eleven";
import { AUDIO_LINES, BRIEFING, type VerdictType } from "../src/inspector";

const env = { ELEVEN_LABS_API_KEY: "el-key", OPENAI_API_KEY: "oa-key" };
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

type Call = { url: string; init?: RequestInit };
/** Replaces the network boundary only; everything under test is real code. */
function stubFetch(handler: (url: string, init?: RequestInit) => Response) {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return calls;
}

const part = (score: number) => ({ score, player_said: "said", reason: "because" });
const modelReply = (over: Record<string, unknown> = {}) => ({
  who: part(40),
  weapon: part(20),
  how: part(20),
  why: part(20),
  total: 5, // the model's arithmetic is not to be trusted
  pass: false,
  verdict_type: "wrong_suspect",
  missed_points: [],
  inspector_reply: "Not bad, Sam.",
  ...over,
});
const openai = (reply: unknown) =>
  new Response(JSON.stringify({ choices: [{ message: { content: typeof reply === "string" ? reply : JSON.stringify(reply) } }] }));

const typed = (text: string) =>
  new Request("http://x/api/eleven/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text }),
  });
const bodyOf = (c: Call) => JSON.parse(String(c.init?.body));

describe("POST /api/eleven/report (typed report)", () => {
  test("recomputes the total and passes a full-marks report even if the model's total is wrong", async () => {
    stubFetch(() => openai(modelReply()));
    const res = await eleven.elevenReport(env, typed("Priya killed him with peanut butter"));
    const out = (await res.json()) as any;
    assert.equal(res.status, 200);
    assert.equal(out.total, 100);
    assert.equal(out.pass, true);
    assert.equal(out.verdict_type, "correct");
    assert.equal(out.transcript, "Priya killed him with peanut butter");
    assert.equal(out.inspector_reply, "Not bad, Sam.");
  });

  test("naming the wrong suspect never passes, even if the model says correct", async () => {
    stubFetch(() => openai(modelReply({ who: part(0), verdict_type: "correct", pass: true })));
    const out = (await (await eleven.elevenReport(env, typed("Jason did it"))).json()) as any;
    assert.equal(out.total, 60);
    assert.equal(out.pass, false);
    assert.equal(out.verdict_type, "wrong_suspect");
  });

  test("right killer but under 70 is partial, not correct", async () => {
    stubFetch(() => openai(modelReply({ weapon: part(0), how: part(0), why: part(10), verdict_type: "correct" })));
    const out = (await (await eleven.elevenReport(env, typed("It was Priya"))).json()) as any;
    assert.equal(out.total, 50);
    assert.equal(out.pass, false);
    assert.equal(out.verdict_type, "partial");
  });

  test("70+ without the killer named is not a pass", async () => {
    stubFetch(() => openai(modelReply({ who: part(0), verdict_type: "wrong_suspect" })));
    const out = (await (await eleven.elevenReport(env, typed("x"))).json()) as any;
    assert.equal(out.pass, false);
  });

  test("clamps out-of-range and garbage scores", async () => {
    stubFetch(() => openai(modelReply({ who: part(90), weapon: part(-5), how: { score: "lots" }, why: part(20) })));
    const out = (await (await eleven.elevenReport(env, typed("x"))).json()) as any;
    assert.deepEqual([out.who.score, out.weapon.score, out.how.score, out.why.score], [40, 0, 0, 20]);
    assert.equal(out.total, 60);
  });

  test("keeps the model's no_answer and accident_or_none verdicts", async () => {
    for (const vt of ["no_answer", "accident_or_none"]) {
      stubFetch(() => openai(modelReply({ who: part(0), weapon: part(0), how: part(0), why: part(0), verdict_type: vt })));
      const out = (await (await eleven.elevenReport(env, typed("hm"))).json()) as any;
      assert.equal(out.verdict_type, vt);
    }
  });

  test("an invented verdict_type becomes no_answer so the fallback clip always exists", async () => {
    stubFetch(() => openai(modelReply({ who: part(0), verdict_type: "banana" })));
    const out = (await (await eleven.elevenReport(env, typed("hm"))).json()) as any;
    assert.equal(out.verdict_type, "no_answer");
    assert.ok(AUDIO_LINES[`verdict-${out.verdict_type}`]);
  });

  test("sends the story judge prompt with the report substituted, $ characters intact", async () => {
    const calls = stubFetch(() => openai(modelReply()));
    await eleven.elevenReport(env, typed("it cost $& and $1 and Priya"));
    const msg = bodyOf(calls[0]).messages[0].content as string;
    assert.ok(msg.endsWith("## PLAYER REPORT\nit cost $& and $1 and Priya"));
    assert.ok(!msg.includes("{{PLAYER_REPORT}}"));
    assert.equal(calls[0].url, "https://api.openai.com/v1/chat/completions");
    assert.equal(bodyOf(calls[0]).response_format.type, "json_object");
  });

  test("an empty report is a 422 and never reaches the judge", async () => {
    const calls = stubFetch(() => openai(modelReply()));
    const res = await eleven.elevenReport(env, typed("   "));
    assert.equal(res.status, 422);
    assert.equal(calls.length, 0);
  });

  test("an unreadable judge reply is a 502, not a crash", async () => {
    stubFetch(() => openai("definitely not json"));
    const res = await eleven.elevenReport(env, typed("Priya"));
    assert.equal(res.status, 502);
    assert.match(((await res.json()) as any).error, /^judge:/);
  });
});

describe("POST /api/eleven/report (recorded audio)", () => {
  const upload = () => {
    const fd = new FormData();
    fd.append("file", new File([new Uint8Array([1, 2, 3])], "report.webm", { type: "audio/webm" }));
    return new Request("http://x/api/eleven/report", { method: "POST", body: fd });
  };

  test("transcribes with ElevenLabs Scribe, then judges the transcript", async () => {
    const calls = stubFetch((url) =>
      url.includes("speech-to-text") ? new Response(JSON.stringify({ text: " Priya did it " })) : openai(modelReply()),
    );
    const out = (await (await eleven.elevenReport(env, upload())).json()) as any;
    const stt = calls[0];
    assert.equal(stt.url, "https://api.elevenlabs.io/v1/speech-to-text");
    assert.equal((stt.init?.headers as Record<string, string>)["xi-api-key"], "el-key");
    const form = stt.init?.body as FormData;
    assert.equal(form.get("model_id"), "scribe_v3");
    assert.ok(form.get("file") instanceof File);
    assert.equal(out.transcript, "Priya did it");
    assert.ok(bodyOf(calls[1]).messages[0].content.endsWith("Priya did it"));
  });

  test("a failed transcription is a 502 and the judge is never called", async () => {
    const calls = stubFetch(() => new Response("boom", { status: 500 }));
    const res = await eleven.elevenReport(env, upload());
    assert.equal(res.status, 502);
    assert.match(((await res.json()) as any).error, /^stt:/);
    assert.equal(calls.length, 1);
  });

  test("silence (empty transcript) is a 422", async () => {
    stubFetch(() => new Response(JSON.stringify({ text: "" })));
    assert.equal((await eleven.elevenReport(env, upload())).status, 422);
  });
});

describe("POST /api/eleven/tts", () => {
  const speak = (body: unknown) =>
    new Request("http://x/api/eleven/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  test("speaks with the inspector voice on the fast model and streams the mp3 back", async () => {
    const calls = stubFetch(() => new Response(new Uint8Array([9, 9]), { headers: { "content-type": "audio/mpeg" } }));
    const res = await eleven.elevenTts(env, speak({ text: "Case closed." }));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "audio/mpeg");
    assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [9, 9]);
    assert.ok(calls[0].url.startsWith(`https://api.elevenlabs.io/v1/text-to-speech/${eleven.INSPECTOR_VOICE_ID}?`));
    assert.equal((calls[0].init?.headers as Record<string, string>)["xi-api-key"], "el-key");
    assert.deepEqual(bodyOf(calls[0]), { text: "Case closed.", model_id: "eleven_v4_turbo" });
  });

  test("rejects empty or oversized text without calling ElevenLabs", async () => {
    const calls = stubFetch(() => new Response("x"));
    assert.equal((await eleven.elevenTts(env, speak({ text: "  " }))).status, 400);
    assert.equal((await eleven.elevenTts(env, speak({ text: "a".repeat(2001) }))).status, 400);
    assert.equal(calls.length, 0);
  });

  test("an ElevenLabs failure is a 502", async () => {
    stubFetch(() => new Response("quota", { status: 401 }));
    const res = await eleven.elevenTts(env, speak({ text: "hi" }));
    assert.equal(res.status, 502);
    assert.match(((await res.json()) as any).error, /^tts:/);
  });
});

describe("judge prompt", () => {
  test("is story/game-assets.md section 5 verbatim", () => {
    const md = readFileSync(new URL("../story/game-assets.md", import.meta.url), "utf8");
    const after = md.slice(md.indexOf("## 5. Judge prompt"));
    const start = after.indexOf("```\n") + 4;
    const prompt = after.slice(start, after.indexOf("\n```", start));
    assert.equal((eleven as any).JUDGE_PROMPT, prompt);
  });
});

describe("inspector audio lines", () => {
  test("every verdict type has a pre-rendered fallback line", () => {
    const types: VerdictType[] = ["correct", "partial", "wrong_suspect", "accident_or_none", "no_answer"];
    for (const t of types) assert.ok(AUDIO_LINES[`verdict-${t}`], `missing verdict-${t}`);
  });

  test("one briefing clip per paragraph, plus the report ask and three holding lines", () => {
    const keys = Object.keys(AUDIO_LINES);
    assert.equal(keys.filter((k) => k.startsWith("briefing-")).length, BRIEFING.length);
    assert.equal(keys.filter((k) => k.startsWith("hold-")).length, 3);
    assert.ok(AUDIO_LINES["report-ask"]);
  });
});
