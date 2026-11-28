# CONTEXT — Demo Day Murder

Read this first if you open the repo cold. Visual rules: [DESIGN.md](DESIGN.md). Build brief and locked decisions: [HANDOFF.md](HANDOFF.md). Specs, design, task list: [openspec/changes/demo-day-murder-mystery/](openspec/changes/demo-day-murder-mystery/).

## What this is

A voice-driven murder-mystery browser game built for a Voice AI hackathon (2-hour build). Phone-shaped UI, modern-Sherlock noir. The player is a detective: gets a text and a call from the inspector, reads the case file, interrogates 2 suspects by voice (live voice-to-voice), then records one spoken report. An LLM judge compares it with the hidden solution and the inspector speaks the verdict.

### Status

| Area | State |
|---|---|
| Full flow Start -> Lock -> Messages -> Call -> Hub -> Interview -> Report -> Verdict | Built, typechecks |
| Inworld Realtime connection + suspect replies | Verified live with the dedicated Realtime key (`/api/token` -> session token -> WebSocket); first audio ~0.68 s on the default model |
| Case content (`src/case.ts`) | PLACEHOLDER case (Maya / Daniel / Alex Moreau). Real script pending from the user |
| Push-to-talk with a real mic | NOT verified (preview browser had no mic) |
| `/api/judge` end to end (STT + LLM) | NOT verified |
| `/api/tts` from the Worker in production | NOT verified |
| `pnpm assets` (portraits, evidence art, intro mp3) | NOT run; needs user keys. Missing art = gradient placeholders; missing audio = live TTS, then timed captions |
| Deployment (ChatGPT Sites) | NOT done |

## Glossary (use these words in code and docs)

| Term | Meaning | Where |
|---|---|---|
| Case | The whole story package: title, inspector, victim, intro text, evidence, suspects | `CASE` in `src/case.ts` |
| Inspector | NPC who briefs the player and speaks the verdict (voice Clive) | `CASE.inspector`, `INSPECTOR_VOICE` |
| Suspect | Interviewable NPC with hidden `prompt`, `openers`, `voice`, `look` | `src/types.ts`, `src/case.ts` |
| Evidence / Exhibit | Item in the case file with name, description, context, image | `CASE.evidence` |
| Interview | Live voice session with one suspect | `src/screens/Interview.tsx` |
| Present (evidence) | Player shows an exhibit mid-interview; suspect reacts | `Interview.tsx`, `realtime.ts` |
| Notes | Player's free text, persisted in localStorage (`ddm-notes`) | `notesAtom` in `src/state.ts` |
| Report | The player's single spoken answer: who / weapon / how / why | `src/screens/Report.tsx` |
| Solution | Hidden ground truth. Server-side only | `SOLUTION` in `src/solution.ts`, imported only by `worker/index.ts` |
| Judge | Worker route that transcribes the report and scores it vs Solution | `POST /api/judge` |
| Verdict | Judge result (solved, score, breakdown, debrief) | `verdictAtom`, `Verdict.tsx` |
| Debrief | Inspector's in-character spoken reaction to the verdict | `debrief` field, spoken via `/api/tts` |
| Screen | Top-level view, switched by `screenAtom` (no router) | `Screen` in `src/types.ts` |
| Tab | Case File hub tab: evidence, suspects, notes, report | `Tab`, `tabAtom` in `src/state.ts` |
| Intro call | Scripted inspector briefing: mp3 + captions | `Call.tsx`, `CASE.introCall` |
| Push-to-talk | Mic streams only while button/Space is held; release sends commit + `response.create` | `Interview.tsx`, `audio.ts` `Mic` |
| Session token | Short-lived Inworld token minted by the Worker for the browser | `POST /api/token` |
| Realtime session | Browser WebSocket to Inworld Realtime, one per interview | `Realtime` class in `src/realtime.ts` |

## Architecture

```
                       +---------------------------+
 Browser (React SPA) ->|  Cloudflare Worker        |-> Inworld  (token, TTS, STT)
  Jotai, Tailwind v4   |  worker/index.ts          |-> OpenAI   (gpt-4.1-mini judge)
  /api/health|token|   |  holds INWORLD_API_KEY,   |
  tts|judge           |  INWORLD_API_KEY_REALTIME,|
                       |  OPENAI_API_KEY, SOLUTION |
        |              +---------------------------+
        |  wss://api.inworld.ai/api/v1/realtime/session  (subprotocol bearer_<token>)
        +----------------------------------------------> Inworld Realtime (suspect voice)
                                   PCM16 24 kHz mono both ways
```

- Static assets + SPA fallback served by the Worker (`wrangler.jsonc`: `run_worker_first: ["/api/*"]`).
- `pnpm dev` runs Vite and the Worker together via `@cloudflare/vite-plugin`.

## Key decisions and why

- **No router, tRPC, TanStack, DB.** One `screenAtom` switch and 4 routes. 2-hour budget.
- **Browser talks to Inworld Realtime directly** (token from `/api/token`) instead of a Worker WebSocket proxy: lower latency, less code, key never leaves the server.
- **Push-to-talk, VAD does not auto-reply** (`create_response: false`). App sends commit + `response.create` on release. Mic only streams while held. Avoids cut-offs and noise triggering replies.
- **Suspect LLM `model` omitted** (`SUSPECT_LLM = undefined`): Inworld default router gave ~0.7 s to first audio, the fastest. `openai/gpt-4o-mini` works (~0.95 s). `openai/gpt-4.1-nano` and explicit `google-ai-studio/gemini-2.5-flash` are refused ("not available on your plan"). Verified Nov 2026 on this account.
- **TTS**: `inworld-tts-2` and `inworld-tts-2-flash` both work. Worker `/api/tts` uses `inworld-tts-2`.
- **Reports sent as WAV**: Inworld STT does not list WebM, so the browser records raw PCM and encodes 24 kHz mono WAV (`wavB64` in `src/audio.ts`).
- **Intro call is pre-rendered** (`scripts/gen-assets.ts` -> `public/audio/`), with live TTS then timed captions as fallbacks.
- **Judge**: `gpt-4.1-mini` JSON mode. `solved = who correct AND (weapon OR how correct)`. Lenient wording, strict facts. `/api/judge` also accepts typed `text`.
- **Hosting**: ChatGPT Sites (reportedly Cloudflare Workers with secrets; third-party source, treat as likely, not certain). Sites are private by default: set public before judging. Needs Plus/Pro/Business. Fallback: `pnpm deploy` (wrangler), same code.
- **Secrets / two Inworld key types** (per Inworld docs): a *Standard* key covers TTS, STT, LLM; a *Realtime-only* key covers only the Realtime API. We hold both: `INWORLD_API_KEY` (Standard; `/api/tts`, `/api/judge` STT, `pnpm assets`), `INWORLD_API_KEY_REALTIME` (Realtime-only; `/api/token` for voice-to-voice, required, no fallback), plus `OPENAI_API_KEY`. All sent as `Authorization: Basic <key>` (the base64 value from the portal, unchanged). Browser Realtime needs a *session token* (JWT minted from the key, `new WebSocket(url, ["bearer_" + token])`); session tokens are marked deprecated but are still required for browser Realtime. Local Worker reads `.env`/`.dev.vars`; both gitignored. `GET /api/health` reports which keys are loaded (booleans).
- **Model restrictions are account-level, not key-level**: re-tested with the Realtime key; same result (default + `gpt-4o-mini` OK; `gpt-4.1-nano`, explicit `gemini-2.5-flash` refused with "not available on your plan"). Fix would be billing/credits in the Inworld Portal; not needed since the default model is fastest (~0.68 s).

## Conventions

- Layout: `src/screens/*.tsx` one file per Screen; shared UI in `src/ui.tsx`; state atoms only in `src/state.ts`; types in `src/types.ts`; fetch wrappers in `src/api.ts`; audio in `src/audio.ts`; WebSocket in `src/realtime.ts`; case data in `src/case.ts`, hidden answer in `src/solution.ts`.
- pnpm only. Tailwind v4 tokens live in `src/styles.css` `@theme`; use token classes, not raw hex (see DESIGN.md).
- One brass primary CTA per screen (`btnPrimary` in `ui.tsx`).
- Fail-soft voice: every voice step has a text fallback (typed interview input, typed report, live TTS -> timed captions, gradient placeholders for missing images).
- Never print, log or commit key values. Never read `.env` / `.dev.vars`.

## Gotchas

- `pnpm assets` is `tsx --env-file=.env scripts/gen-assets.ts`; needs `.env` at repo root.
- AudioContext is unlocked on the Start click (autoplay policy). Keep that click.
- Realtime errors like "commit empty" are intentionally ignored.
- **SOLUTION is server-only**: it lives in `src/solution.ts`, imported only by `worker/index.ts` (verified absent from the client bundle). Never import it from client code. Suspect hidden `prompt`s are in `CASE` and ship to the client by design (needed for `session.update`).

## Open questions / next steps

1. Map the user's real script into `src/case.ts` (introMessages, introCall, evidence, suspects incl. hidden prompts, openers, `look`, inspector) and the answer in `src/solution.ts`.
2. Run `pnpm assets` (OpenAI gpt-image-1 -> `public/img/`, Inworld TTS -> `public/audio/`).
3. Live mic test of push-to-talk and evidence presenting.
4. Test `/api/judge` and `/api/tts` end to end with real keys.
5. Deploy to ChatGPT Sites by the ~1h15m mark; set secrets, make site public.
