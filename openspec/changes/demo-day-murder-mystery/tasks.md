## 1. Setup (target: 0:00–0:15)

- [x] 1.1 Create `package.json` (scripts: `dev`=`vite`, `build`=`vite build`, `deploy`=`vite build && wrangler deploy`, `assets`=`tsx scripts/gen-assets.ts`), install react, react-dom, jotai, vite, @vitejs/plugin-react, @cloudflare/vite-plugin, wrangler, typescript, tsx, @types/react, @types/react-dom
- [x] 1.2 Add `vite.config.ts` (react + cloudflare plugins), `tsconfig.json`, `wrangler.jsonc` (main `worker/index.ts`, assets SPA fallback, `run_worker_first: ["/api/*"]`), `index.html` with Google Fonts
- [x] 1.3 Ensure `.env`, `.dev.vars` are gitignored; read `INWORLD_API_KEY`, `OPENAI_API_KEY` from env
- [ ] 1.4 `npm run dev` serves a hello page and `GET /api/health` returns ok

## 2. Case content & assets (0:15–0:30, runs in parallel)

- [x] 2.1 Write `src/case.ts` with types and a short placeholder case (2 suspects, 4 evidence, solution) — user replaces with their script
- [ ] 2.2 Write `scripts/gen-assets.ts`: OpenAI `gpt-image-1` → `public/img/*.png` (inspector, suspects, evidence, background) using the design style suffix; Inworld TTS → `public/audio/intro-<n>.mp3` for each `CASE.introCall` line; skip files that already exist
- [ ] 2.3 Run `npm run assets` in the background once keys are present

## 3. Backend (0:30–0:45)

- [x] 3.1 `worker/index.ts`: router for `/api/token`, `/api/tts`, `/api/judge`; JSON errors with status codes
- [x] 3.2 `/api/token` → Inworld session token
- [x] 3.3 `/api/tts` → Inworld TTS, returns base64 MP3
- [x] 3.4 `/api/judge` → Inworld STT (if audio) → OpenAI judge JSON per design
- [ ] 3.5 `src/api.ts` typed client helpers; curl-test all three routes

## 4. UI shell & intro (0:45–1:05)

- [ ] 4.1 `src/state.ts` atoms; `App.tsx` screen switch inside `PhoneFrame` (status bar, notch, full-bleed background)
- [ ] 4.2 Tailwind v4 theme per DESIGN.md (tokens + keyframes already in src/styles.css); build shared UI bits (PhoneFrame, buttons, bubbles) with utility classes
- [ ] 4.3 Start screen → Lock screen with notification
- [ ] 4.4 Messages thread with sequential typing + Accept
- [ ] 4.5 Incoming call + scripted call with captions, timer, hang-up, `/api/tts` fallback

## 5. Case File hub (1:05–1:15)

- [ ] 5.1 Tabs: Evidence (cards + detail modal + image fallback), Suspects (cards + Interview + Interviewed marker), Notes (`atomWithStorage`), Report (prompts + Call the Inspector)

## 6. Voice interview (1:15–1:40) — highest risk, test early with real keys

- [ ] 6.1 `src/audio.ts`: mic capture via AudioWorklet → PCM16 24 kHz base64 chunks; PCM16 playback queue with `stop()`; `encodeWav()`
- [ ] 6.2 `src/realtime.ts`: connect with token, `session.update`, `appendAudio`, `commitAndRespond`, `sendText`, event callbacks (audio delta, transcript delta, errors), `close`
- [ ] 6.3 Interview screen: portrait with speaking ring, hold-to-talk (mouse/touch/space), barge-in, evidence tray, opener chips, text input, transcript bubbles, End Interview
- [ ] 6.4 Verify a full spoken Q&A with each suspect; tune prompt for 1–3 sentence answers; swap `SUSPECT_LLM` if quality/latency is off

## 7. Report & verdict (1:40–1:50)

- [ ] 7.1 Report screen: call-style UI, record toggle + timer → WAV → `/api/judge`; type-instead fallback; loading state; retry on error
- [ ] 7.2 Verdict screen: stamp, score, breakdown, transcript, debrief via `/api/tts`, Play Again

## 8. Deploy & polish (1:50–2:00)

- [ ] 8.1 Deploy to ChatGPT Sites with secrets set; make site public (fallback: `npm run deploy` to Cloudflare)
- [ ] 8.2 Smoke test full loop on prod URL with mic in Chrome
- [ ] 8.3 Paste in the user's final case script, regenerate assets, redeploy
