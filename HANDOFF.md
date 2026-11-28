# Handoff — Demo Day Murder (voice murder-mystery game)

Paste everything in the "Starting prompt" block into a fresh AI coding agent session opened at this repo root.

---

## Starting prompt

```
You are implementing a browser voice murder-mystery game for a Voice AI hackathon. Hard time limit: ~2 hours total, including deploy. Optimise for a working, visually stunning demo over completeness. No tests beyond smoke checks.

SOURCE OF TRUTH (read these first, fully, before writing code):
- openspec/changes/demo-day-murder-mystery/proposal.md  — what & why
- openspec/changes/demo-day-murder-mystery/design.md    — every technical decision, API endpoints, request bodies, session.update JSON, visual design
- openspec/changes/demo-day-murder-mystery/specs/*/spec.md — behaviour requirements + scenarios
- openspec/changes/demo-day-murder-mystery/tasks.md     — ordered checklist with time targets. Tick `- [x]` as you finish each task.

LOCKED DECISIONS (do not re-litigate):
- Vite + React + TypeScript + Jotai. No router (a `screenAtom` switch), no tRPC, no TanStack, Tailwind CSS v4 (tokens in src/styles.css @theme; pnpm only), no database.
- Backend = one Cloudflare Worker fetch handler at `worker/index.ts` via `@cloudflare/vite-plugin` (target host: ChatGPT Sites, which runs on Cloudflare Workers). Routes: POST /api/token, /api/tts, /api/judge. Keys only server-side.
- Secrets: INWORLD_API_KEY (already base64 — send as `Authorization: Basic <key>` unchanged), OPENAI_API_KEY, plus INWORLD_API_KEY_REALTIME (a separate Realtime-only Inworld key: used only by /api/token to mint the browser session token; TTS/STT keep the Standard key). The user put them in `.env` at repo root. For local Worker dev, copy them into `.dev.vars` (add `.dev.vars` to .gitignore). Never print, log or commit key values. Never read `.env` into your context; use `cp .env .dev.vars` or have the user do it if sandboxed.
- Suspect interviews: browser connects DIRECTLY to Inworld Realtime WebSocket (OpenAI-Realtime-compatible) using a session token from /api/token. PCM16 24 kHz mono both ways. Push-to-talk. SUSPECT_LLM = undefined (omit model: Inworld default, measured fastest ~0.7s; gpt-4.1-nano is NOT enabled on our plan), TTS model 'inworld-tts-2-flash'. Swap SUSPECT_LLM to 'google-ai-studio/gemini-2.5-flash' if role-play is poor.
- Inspector intro call = pre-rendered MP3s (scripts/gen-assets.ts) + captions; one-way, player only taps Accept / answers.
- Report = one voice recording → WAV → Inworld STT → OpenAI judge (gpt-4.1-mini, JSON mode) → inspector speaks verdict via /api/tts.
- Voices: inspector Clive, male suspect Timothy, female suspect Ashley.
- Look: follow DESIGN.md (repo root) as the source of truth for theme, tokens, components, motion, copy and the shared AI image style suffix. Phone frame, modern Sherlock Holmes noir, "visually stunning, eye-catching"; AI-generated stylized 3D life-sim game-render art via OpenAI gpt-image-1, generated once by scripts/gen-assets.ts into public/img/. UI must still look good with placeholder gradients if images are missing.

CASE CONTENT:
- The user is writing the murder-mystery script. Put a short PLACEHOLDER case in src/case.ts (typed exactly per design.md) so the loop is playable now. When the user pastes their script, map it into src/case.ts (introMessages, introCall lines, evidence, suspects with full hidden prompts + openers) and src/solution.ts (SOLUTION, server-only), then re-run `npm run assets`.
- Suspect prompts must enforce: stay in character, never reveal being an AI, 1–3 spoken sentences per reply, never confess outright unless confronted with the decisive evidence.

KNOWN RISKS (from design.md — handle as described there):
- Inworld manual `input_audio_buffer.commit` for push-to-talk is undocumented → fall back to VAD auto-commit + only stream mic while held.
- Inworld STT does not list WebM → always send WAV encoded from raw PCM.
- AudioContext must be created/resumed on the Start click (autoplay policy).
- ChatGPT Sites deploy happens via ChatGPT/Codex, not CLI. Get a deploy working by ~1h15m. Fallback: `npx wrangler deploy`.

WORKING STYLE:
- Follow tasks.md order. Do the highest-risk piece (section 6, voice interview) as soon as the backend token route works — test it with real keys immediately.
- Keep files few and small: src/{main.tsx,App.tsx,state.ts,case.ts,api.ts,audio.ts,realtime.ts,styles.css}, src/screens/*.tsx, worker/index.ts, scripts/gen-assets.ts.
- Kick off `npm run assets` in the background as soon as it exists; it takes minutes.
- After each section, run `npx tsc --noEmit` and click through the flow in the browser.
- Commit after each section (small commits). Don't push unless asked.
- When done, report: what works end-to-end, what's stubbed, the prod URL, and anything the user must do (paste script, set Sites secrets, make site public).

Start now with tasks.md section 1.
```

---

## Notes for the human

- **Before starting:** make sure `.env` holds `INWORLD_API_KEY=...`, `INWORLD_API_KEY_REALTIME=...` and `OPENAI_API_KEY=...`, then run `cp .env .dev.vars`. The agent's sandbox can't read `.env`.
- **Your script:** when it's ready, paste it to the agent with "map this into src/case.ts and regenerate assets".
- **Deploy:** in ChatGPT, open Sites (Plus/Pro required). Add both secrets, deploy, then switch the site to **public**.
- **Assumptions to double-check:**
  - ChatGPT Sites runs on Cloudflare Workers. This came from third-party write-ups.
  - Inworld's manual commit for push-to-talk is undocumented.
  - Suspect LLM: model omitted (Inworld default), measured ~0.7s to first audio on our account. gpt-4o-mini works (~0.95s); gpt-4.1-nano and explicit gemini-2.5-flash are not enabled on our plan.
