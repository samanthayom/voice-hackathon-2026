## Why

We have ~2 hours at a Voice AI hackathon to ship a playable, eye-catching browser game. A voice-first murder mystery ("Demo Day Murder") shows off Inworld voice-to-voice, TTS and STT in a way judges can feel in under 5 minutes: you get a call from an inspector, interrogate suspects out loud, then phone in your accusation and get judged by an LLM.

## What Changes

- New single-page web game (React + TypeScript + Vite), phone-shaped UI, modern-Sherlock look with AI-generated stylized 3D ("life-sim game render") art.
- **Phone intro**: lock screen → message thread from the inspector → player taps **Accept** → incoming call → pre-rendered inspector TTS monologue with captions → hang up.
- **Case file hub**: tabs for Evidence (3–5 cards with image + description), Suspects (2), Notes (free-text, saved locally), Report.
- **Suspect interview**: live Inworld Realtime voice-to-voice session per suspect, push-to-talk, evidence tray to "present" evidence mid-interview, text-input fallback.
- **Report & verdict**: player records one voice report (who / weapon / how / why) → Inworld STT → OpenAI LLM judge compares against hidden solution → inspector speaks the verdict via Inworld TTS.
- Tiny backend as a Cloudflare-Worker-style `fetch` handler (ChatGPT Sites runtime) with three routes: session token, TTS proxy, judge. API keys never reach the browser.
- One-off asset script that pre-generates images (OpenAI image API) and the inspector intro MP3 (Inworld TTS).
- Case content (story, suspects, evidence, solution) lives in one typed file `src/case.ts`; the user supplies the script and it is pasted in.

## Capabilities

### New Capabilities
- `phone-intro`: start screen, phone lock screen, inspector message thread with Accept, incoming call + scripted inspector call with captions.
- `case-file`: case hub with Evidence, Suspects, Notes and Report tabs; evidence cards; local notes persistence.
- `suspect-interview`: live voice-to-voice interrogation of a suspect via Inworld Realtime, push-to-talk, presenting evidence, text fallback.
- `case-verdict`: voice report capture, transcription, LLM-as-judge scoring against the solution, spoken verdict screen.

### Modified Capabilities
- (none — greenfield repo)

## Impact

- New code: `index.html`, `src/**` (React app), `worker/index.ts` (backend), `scripts/gen-assets.ts`, `public/img/**`, `public/audio/**`.
- New deps: react, react-dom, jotai, vite, @vitejs/plugin-react, @cloudflare/vite-plugin, wrangler, typescript, tsx.
- External APIs: Inworld (Realtime WebSocket, TTS REST, STT REST, session tokens), OpenAI (chat completions for judge, image generation at build time).
- Secrets: `INWORLD_API_KEY` (TTS/STT), `INWORLD_API_KEY_REALTIME` (voice-to-voice), `OPENAI_API_KEY` (local `.dev.vars`/`.env`; Sites secrets in prod).
- Deploy: ChatGPT Sites (Cloudflare Workers runtime); fallback `wrangler deploy` to Cloudflare.
