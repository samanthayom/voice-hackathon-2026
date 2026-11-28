# Demo Day Murder

A voice-driven murder mystery in your browser: interrogate suspects out loud, then name the killer with your voice.

## How it plays

- **Start** tap (unlocks audio), then a phone lock screen shows a notification from the inspector.
- **Messages**: the inspector texts; you tap Accept.
- **Incoming call**: a scripted briefing with captions (pre-rendered Inworld TTS, live TTS fallback, then timed captions).
- **Case File** hub with tabs: Evidence, Suspects, Notes, Report.
- **Interrogate** each of the 2 suspects voice-to-voice (push-to-talk). Present evidence mid-interview. A typed fallback is available.
- **Report**: record one spoken report covering who, weapon, how and why.
- **Verdict**: speech-to-text, then an LLM judge compares it with the hidden solution. The inspector speaks the verdict and a CASE SOLVED / CASE COLD stamp lands.

Look: phone frame, modern-Sherlock noir ([DESIGN.md](DESIGN.md)).

# Demo Link
[Link to the Game on Vercel](https://demo-day-murder.vercel.app)

## Tech stack

Vite 8, React 19, TypeScript, Jotai, Tailwind CSS v4. One web-standard `fetch` handler (`worker/index.ts`), deployed as a Vercel Function (`api/index.ts`) and served locally by a small Vite middleware (`vite.config.ts`). Inworld (Realtime voice, TTS, STT) and OpenAI (`gpt-4.1-mini` judge, `gpt-image-1` art). No router, no database; notes live in localStorage.

## Quick start

Prereqs: Node 20+, pnpm.

```bash
pnpm install
# create .env with your keys:
#   INWORLD_API_KEY=...            (Standard key: TTS + STT)
#   INWORLD_API_KEY_REALTIME=...   (Realtime-only key: suspect voice sessions)
#   OPENAI_API_KEY=...
#   ELEVEN_LABS_API_KEY=...
pnpm dev                  # http://localhost:5173 (the /api middleware reads .env)
pnpm assets               # once: generate portraits, evidence art, intro audio
```

Other scripts: `pnpm build` (typecheck + build), `pnpm typecheck`, `pnpm deploy` (`vercel deploy --prod`).

`.env` is gitignored. Keys stay server-side.

**Two Inworld keys.** Inworld issues a *Standard* key (TTS, STT, LLM) and a *Realtime-only* key (Realtime API only; smaller blast radius if leaked). `/api/token` mints the browser's Realtime (voice-to-voice) session token from `INWORLD_API_KEY_REALTIME` only, and returns an error if it is unset. `/api/tts` and `/api/judge` use `INWORLD_API_KEY`. `GET /api/health` reports which keys are loaded (booleans only).

## Project structure

```
src/
  App.tsx          screen switch (no router)
  case.ts          the case: story, evidence, suspects
  solution.ts      hidden answer (server-only, used by the Worker)
  state.ts         Jotai atoms (screen, tab, notes, verdict)
  types.ts         shared types
  api.ts           fetch wrappers for /api/*
  audio.ts         mic capture, playback, PCM -> WAV
  realtime.ts      Inworld Realtime WebSocket client
  ui.tsx           shared UI (phone frame, buttons, icons)
  styles.css       Tailwind v4 theme tokens
  screens/         Start, Lock, Messages, Call, Hub, Interview, Report, Verdict
worker/index.ts    /api/health, /api/token, /api/tts, /api/judge
scripts/gen-assets.ts  image + audio generation -> public/img, public/audio
openspec/          specs, design and tasks for the build
```

## Configuration

- **Edit the case** in `src/case.ts`: `introMessages`, `introCall`, `evidence`, `suspects` (hidden `prompt`, `openers`, `look`, `voice`), `inspector`; put the hidden answer in `src/solution.ts`. Re-run `pnpm assets` afterwards. The shipped case is a placeholder.
- **Voices**: inspector `INSPECTOR_VOICE` (Clive); per-suspect `voice` (Ashley, Timothy).
- **`SUSPECT_LLM`**: `undefined` uses Inworld's default router (fastest, ~0.7 s to first audio in our tests). `openai/gpt-4o-mini` also works. Some models (e.g. `openai/gpt-4.1-nano`, explicit `google-ai-studio/gemini-2.5-flash`) are refused on our current Inworld account. This is a billing/plan limit, not a key problem (same result with the Realtime key). Adding a billing method and credits in the Inworld Portal may unlock them.

## How voice works

- **Suspects**: the browser gets a session token from `/api/token` and opens a WebSocket straight to Inworld Realtime. PCM16, 24 kHz mono. The mic streams only while you hold the button (or Space); on release the app commits audio and requests a reply.
- **Report**: recorded as PCM, encoded to WAV in the browser, sent to `/api/judge` (Inworld STT, then OpenAI judge).
- **Inspector**: pre-rendered mp3 for the intro; live `/api/tts` for the verdict.

## Deploy

**Vercel (primary):** the project is connected to GitHub, so every push to `main` deploys to production. `vercel.json` builds with `pnpm run build` and rewrites `/api/*` to the single function in `api/index.ts`. Secrets (`INWORLD_API_KEY`, `INWORLD_API_KEY_REALTIME`, `OPENAI_API_KEY`, `ELEVEN_LABS_API_KEY`) live in the Vercel project's Settings → Environment Variables. Manual deploy: `pnpm deploy`.

**Live (Lovable):** https://demo-day-murder.lovable.app — unlisted (noindex + robots.txt), anyone with the link can open it. Editor: https://lovable.dev/projects/565d76b2-3729-4b22-98a3-6be9eb7e2ef0

The Lovable project is a port of this repo, not a sync of it: Lovable's stack is TanStack Start, so `/api/*` became server functions (`src/lib/game.functions.ts` + `game.server.ts`, which holds `SOLUTION`) and `App.tsx` became `src/routes/index.tsx` (`ssr: false`). Other files are copied verbatim. To ship changes made here, send the changed files to the Lovable project's agent, then republish. Secrets (`INWORLD_API_KEY`, `INWORLD_API_KEY_REALTIME`, `OPENAI_API_KEY`) live in the Lovable project's Settings → Secrets.

Other options:

1. `pnpm build` to check it compiles.
2. ChatGPT Sites is no longer supported; the Cloudflare Workers setup was removed in favour of Vercel.

## Troubleshooting

- **Mic does not work**: allow microphone permission; browsers require HTTPS (or localhost) for mic access.
- **"This model is currently not available on your plan"**: set `SUSPECT_LLM` back to `undefined` in `src/case.ts`.
- **Gray gradients instead of art / live voice instead of recordings**: run `pnpm assets`.
- **502 from `/api/*`**: an API key is wrong or missing; recheck `.env` (local) or the Vercel environment variables, then restart `pnpm dev`. Open `/api/health` to see which of the three keys the Worker loaded.
- **Interview stuck on "Connecting" / token errors**: the Realtime key must be a *Realtime-only* or Standard key from the same Inworld workspace; an expired session token (`token_expired`) just needs a fresh interview.

## Credits

Voice (Realtime, TTS, STT) by [Inworld](https://inworld.ai). Judge and image generation by [OpenAI](https://openai.com). Built for a Voice AI hackathon.
