## Context

Greenfield repo, 2-hour hackathon build, solo dev + AI agent. Must run in a browser, deploy to **ChatGPT Sites** (runs on Cloudflare Workers with secrets/env vars; outbound HTTPS + WebSockets allowed — sourced from third-party write-ups, treat as likely-not-certain). Voice must use **Inworld**; LLM judge uses **OpenAI**. No database. Case script is written by the user and will be pasted into `src/case.ts`.

## Goals / Non-Goals

**Goals:**
- Full playable loop: intro call → evidence → interview 2 suspects → voice report → verdict.
- Visually stunning in a demo: phone frame, cinematic modern-Sherlock mood, AI-generated stylized 3D art.
- Demo-proof: the opening never depends on a live API; every voice step has a text fallback.

**Non-Goals:**
- Accounts, saves across devices, database, multiple cases, mobile-native app, i18n, tests beyond a smoke check.
- Live voice-to-voice for the inspector (intro is scripted one-way; report is one-way STT).
- Structured notebook (plain textarea only).

## Decisions

### Stack: Vite + React + TypeScript + Jotai, no router, no tRPC
- One `screenAtom` (`'start' | 'lock' | 'messages' | 'call' | 'hub' | 'interview' | 'report' | 'verdict'`) drives a switch in `App.tsx`. Other atoms: `activeSuspectAtom`, `notesAtom` (`atomWithStorage`), `verdictAtom`, `interviewedAtom`.
- **Alternatives:** TanStack Router — overkill for a linear 8-screen flow. tRPC — 3 endpoints; a shared `src/api.ts` with typed request/response interfaces gives the same safety with zero setup. TanStack Query — 3 one-shot calls; plain `fetch` in handlers is enough. (User floated tRPC/TanStack as "maybe"; this is the agent's call — add later if wanted.)

### Backend: one Worker `fetch` handler via `@cloudflare/vite-plugin`
- `worker/index.ts`, routes under `/api/*`; static assets served by the Workers assets binding (`wrangler.jsonc` → `assets.not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`).
- `npm run dev` = `vite` (plugin runs the Worker locally in workerd). Same code deploys to ChatGPT Sites or `wrangler deploy`.
- **Alternative:** Express/Node — doesn't run on Workers/Sites.

Routes:
| Route | In | Out | Calls |
|---|---|---|---|
| `POST /api/token` | `{}` | `{token}` | Inworld `POST https://api.inworld.ai/v1/sessionTokens/token:generate`, `Authorization: Basic ${INWORLD_API_KEY_REALTIME}`, body `{}` |
| `POST /api/tts` | `{text, voiceId}` | `{audioContent}` (base64 MP3) | Inworld `POST https://api.inworld.ai/tts/v1/voice` body `{text, voiceId, modelId:"inworld-tts-2", audioConfig:{audioEncoding:"MP3"}}` |
| `POST /api/judge` | `{wavBase64?}` or `{text?}` | `{transcript, solved, score, breakdown:{who,weapon,how,why}, debrief}` | Inworld STT `POST https://api.inworld.ai/stt/v1/transcribe` body `{transcribeConfig:{modelId:"inworld/inworld-stt-1",audioEncoding:"AUTO_DETECT"},audioData:{content}}` → transcript at `transcription.transcript`; then OpenAI `POST https://api.openai.com/v1/chat/completions` model `gpt-4.1-mini`, `response_format:{type:"json_object"}` |

The judge imports `SOLUTION` from `src/solution.ts` (server-only; never import it from client code).

### Suspect voice: browser connects directly to Inworld Realtime
- Browser gets a session token from `/api/token`, opens `new WebSocket("wss://api.inworld.ai/api/v1/realtime/session?key=" + crypto.randomUUID() + "&protocol=realtime", ["bearer_" + token])`. No WS proxy through the Worker (avoids Worker connection limits). Protocol is OpenAI-Realtime-compatible.
- On `session.created` send `session.update`:
  ```ts
  { type:'session.update', session:{ type:'realtime',
    model: SUSPECT_LLM, instructions: suspect.prompt,
    output_modalities:['audio','text'],
    audio:{ input:{ format:{type:'audio/pcm',rate:24000},
                    transcription:{model:'inworld/inworld-stt-1'},
                    turn_detection:{ type:'semantic_vad', eagerness:'high', create_response:false, interrupt_response:true } },
            output:{ format:{type:'audio/pcm',rate:24000}, voice: suspect.voice, model:'inworld-tts-2-flash', speed:1.0 } } } }
  ```
- **Model (fastest):** `SUSPECT_LLM = undefined (default model; see src/case.ts)` (smallest/lowest-latency of the documented options). If role-play quality is too weak, swap the one constant to `google-ai-studio/gemini-2.5-flash` (Inworld default) or `openai/gpt-4o-mini`. TTS uses `inworld-tts-2-flash` ("fastest, most cost-efficient"). Keep suspect prompts demanding short answers (1–3 sentences) — reply length is the biggest latency lever.
- **Push-to-talk:** mic is captured continuously (AudioWorklet → Float32 → PCM16 @24 kHz → base64, ~80 ms chunks) but **only appended while the button is held**. On release: send `input_audio_buffer.commit` then `response.create`. `create_response:false` stops VAD auto-replying. If `commit` errors, fall back to just `response.create` (VAD will already have committed).
- **Playback:** `response.output_audio.delta` → decode base64 PCM16 → schedule on an `AudioContext({sampleRate:24000})` queue. On `input_audio_buffer.speech_started` or when the button is pressed, stop queued playback (barge-in).
- **Transcript UI:** show assistant text from `response.output_audio_transcript.delta` (and/or `response.output_text.delta`) and user transcription from `conversation.item.input_audio_transcription.completed`, if emitted. Captions are nice-to-have; don't block on them.
- **Present evidence:** tap evidence card → `conversation.item.create` with `input_text` "[The detective places EVIDENCE in front of you: NAME — DESCRIPTION. React to it.]" → `response.create`.
- **Text fallback:** input box → same `conversation.item.create` with the typed question.
- **Alternative:** STT→LLM→TTS pipeline through our backend — slower and more code.

### Inspector intro: pre-rendered audio, captions from script
- `scripts/gen-assets.ts` (run with `npx tsx`) calls Inworld TTS for each line in `CASE.introCall` and writes `public/audio/intro-<n>.mp3`; plays sequentially with captions. Zero runtime API dependency for the opener. If files are missing at runtime, fall back to `/api/tts` live.
- Verdict line is synthesized live via `/api/tts` (it's dynamic).

### Report capture: WAV from raw PCM
- Inworld STT doesn't list WebM; reuse the same PCM capture, encode a 24 kHz mono 16-bit WAV in the browser (~20-line helper), base64 → `/api/judge`.

### Judge
- System prompt: "You are the case judge. Compare the detective's report to the solution. Score 1 point each for who, weapon, how, why. solved = who correct AND (weapon OR how) correct. Be lenient on wording, strict on facts. Return JSON {solved, score, breakdown:{who,weapon,how,why: {correct:boolean, note:string}}, debrief} where debrief is 2–3 sentences spoken by the inspector in character."
- Verdict screen shows CASE SOLVED / CASE COLD stamp, score x/4, breakdown, and plays debrief via `/api/tts` with the inspector voice.

### Case content: single typed file
```ts
// src/case.ts
export type Evidence = { id:string; name:string; description:string; context:string; image:string };
export type Suspect = { id:string; name:string; role:string; image:string; voice:string; bio:string; openers:string[]; prompt:string };
export const CASE = { title, victim, introMessages: string[], introCall: string[], evidence: Evidence[], suspects: Suspect[] };
export const SOLUTION = { who, weapon, how, why };
```
- Suspect `prompt` = persona + what they know + what they lie about + what makes them crack + hard rules ("stay in character, never reveal you are an AI, answer in 1–3 spoken sentences, never state the solution outright").
- `openers` = suggested starter questions shown as chips.
- Until the user pastes their script, ship a short placeholder case so the loop is testable.

### Voices
- Inspector `Clive` (calm British male), male suspect `Timothy`, female suspect `Ashley` (stock Inworld voice IDs). Optionally run `GET https://api.inworld.ai/voices/v1/voices` once to find a gruffer inspector.

### Visual design
- **Source of truth: `DESIGN.md` at repo root.** Styling = Tailwind CSS v4 (`@tailwindcss/vite`), tokens in `src/styles.css` `@theme`. The bullets below are a summary only.
- Desktop: phone frame (~390×844, rounded 48px, subtle bezel) centred over a full-bleed blurred AI background (rainy London night / demo-day hall). Mobile: phone frame becomes full-screen.
- Palette: near-black `#0d0f12`, charcoal `#1a1d22`, brass `#c9a227`, blood red `#8b1e1e` for accents, parchment `#e8dcc0` for case paper. Fonts (Google Fonts): `Playfair Display` (headings), `Inter` (UI), `JetBrains Mono` (case labels/timestamps).
- Motion: CSS only — message bubbles slide in with typing dots, incoming-call pulse ring, evidence cards flip/raise on hover, "CASE SOLVED" rubber-stamp scale-in. iOS-like phone chrome (status bar, notch).
- Art (`scripts/gen-assets.ts`, OpenAI `gpt-image-1`, 1024×1024 or 1024×1536): style suffix "stylized 3D video game character render, life-simulation game art style, soft cinematic lighting, modern London noir, high detail" for portraits; evidence as "stylized 3D game item render on dark evidence table, dramatic spotlight". ~9 images: inspector, 2 suspects, 4–5 evidence, 1 background. Save to `public/img/`.

## Risks / Trade-offs

- [ChatGPT Sites deploy is unfamiliar / through ChatGPT UI, not CLI] → Deploy a hello-world early (by ~1h15m). Fallback: `npx wrangler deploy` (same code).
- [Push-to-talk manual commit not documented by Inworld] → Fallback: VAD with `create_response:true`, and mic audio only sent while held.
- [default-model role-play too shallow] → set SUSPECT_LLM to openai/gpt-4o-mini (the only explicit model verified enabled) / gpt-4o-mini.
- [Session token endpoint marked deprecated] → still required for browser Realtime per docs; if it fails, proxy WS through the Worker as last resort.
- [Mic permission / HTTPS] → getUserMedia needs secure context; localhost and Sites URL are fine. Request mic on first interview with a clear prompt.
- [AudioContext autoplay policy] → create/resume AudioContext on the Start button click.
- [Sites are private by default] → set site to public before judging.
- [Image gen takes minutes] → run the asset script in parallel with coding; UI must render gracefully with placeholder gradients if images are missing.

## Migration Plan

Greenfield. Deploy: set `INWORLD_API_KEY`, `INWORLD_API_KEY_REALTIME`, `OPENAI_API_KEY` as Sites secrets → deploy → make public → smoke test full loop on the prod URL with mic.

## Open Questions

- Final case script (user supplying) — drives `src/case.ts`, image prompts, intro audio.
- Exact Inworld realtime event names for transcripts (verify live; captions are optional).
