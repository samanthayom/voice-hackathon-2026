# Handoff — Inspector start & end sections (ElevenLabs)

Open a fresh agent session at the repo root and paste the starting prompt below.

## Before you paste

- Check out the branch:
  ```bash
  git switch feat/inspector-start-end
  ```
- Keys are read from `.env` (it must hold `ELEVEN_LABS_API_KEY` and `OPENAI_API_KEY`). `pnpm inspector-audio` loads `.env` directly.
- Samantha works in parallel on the investigation middle (Hub, Interview, `case.ts`) on her own branch.

---

## Starting prompt

```
You are implementing ONE section of a collaborative hackathon game: the opening and closing phone calls with Inspector Daryl Tan in "Demo Day", a browser voice murder mystery (Vite + React + TS + Jotai + Tailwind v4, Cloudflare Worker backend via @cloudflare/vite-plugin). A teammate (Samantha) is building the investigation middle in parallel on another branch. Time is short: optimise for a working, testable demo of these two sections.

BRANCH: feat/inspector-start-end (already checked out, based on latest main). Commit small and often on this branch. Do not push, merge or rebase unless the user asks.

READ FIRST, FULLY, BEFORE CODING:
1. openspec/changes/inspector-start-end-voice/proposal.md — scope + file ownership
2. openspec/changes/inspector-start-end-voice/design.md — routes, models, judge, recording, voice search, screen flow
3. openspec/changes/inspector-start-end-voice/specs/*/spec.md — behaviour + scenarios (your acceptance tests)
4. openspec/changes/inspector-start-end-voice/tasks.md — do these in order; tick `- [x]` as each is done
5. story/game-assets.md §1.1–1.4, §1.6 (chat/flow copy), §2 (briefing script), §3 (report ask, holding lines, fallback verdicts), §5 (judge prompt — use VERBATIM). story/story-bible.md wins on facts.
6. Existing code you'll change: src/screens/{Start,Lock,Messages,Call,Report,Verdict}.tsx, src/solution.ts, src/audio.ts (reuse Mic/wavB64/playClip/unlockAudio), src/ui.tsx (reuse components, don't edit), worker/index.ts, CONTEXT.md, DESIGN.md.

HARD RULES — NO MERGE CONFLICTS WITH SAMANTHA:
- Edit freely ONLY: src/screens/{Start,Lock,Messages,Call,Report,Verdict}.tsx, src/solution.ts, and NEW files src/inspector.ts, src/eleven.ts, worker/eleven.ts, scripts/gen-inspector-audio.ts, public/audio/inspector/**.
- Shared files — ADD lines only, never modify or delete existing lines: worker/index.ts (import, Env field ELEVEN_LABS_API_KEY, two route lines, health flag), src/state.ts (hash-based screenAtom default is the one allowed edit), package.json (one script).
- DO NOT TOUCH: src/screens/Hub.tsx, src/screens/Interview.tsx, src/case.ts, src/realtime.ts, src/types.ts, src/api.ts, src/App.tsx, src/ui.tsx, src/styles.css. Keep the existing Inworld /api/tts and /api/judge in place, unused.
- Inspector content lives in src/inspector.ts. Call.tsx/Report.tsx/Verdict.tsx stop reading CASE.introCall / CASE.inspector.
- Before finishing, run `git diff main --stat` and confirm only allowed files changed.

LOCKED DECISIONS (don't re-litigate):
- All inspector speech = ElevenLabs. Pre-rendered fixed lines: model eleven_v4 (supports audio tags like [deadpan], [sighs]). Live verdict (inspector_reply only): eleven_v4_turbo. TTS: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128, header xi-api-key, body {text, model_id}. Response = raw MP3 bytes.
- Report STT = ElevenLabs Scribe: POST https://api.elevenlabs.io/v1/speech-to-text, multipart model_id=scribe_v3 + file. Transcript at .text. Record with MediaRecorder (webm/opus, or mp4 on Safari). Test WebM FIRST; if rejected, fall back to the existing WAV path in src/audio.ts. Keep a "type instead" fallback.
- Judge = OpenAI gpt-4.1-mini, JSON mode, story/game-assets.md §5 prompt verbatim. Server recomputes total = sum of parts and pass = total >= 70 && who.score === 40.
- Keys stay server-side (Worker). Env var name: ELEVEN_LABS_API_KEY. Never print, log, cat or commit key values. Load keys only via `--env-file=.env`; never read .env into your context.
- Start and end sections stay PHONE UI (chat + call screens). Samantha's middle is not your concern.
- Inspector voice: a ~60-year-old Singaporean kopitiam "uncle" (warm, gravelly, unhurried, dry humour, Singlish cadence, still clearly understandable). Follow design.md: search the shared voice library first (GET /v1/shared-voices with search terms singapore / uncle / singlish / hokkien / malaysian chinese, male, old), else Voice Design. Starting IDs (unverified, middle-aged): Mun owsLoyJNU4K7ctU6NF7F, Lim aFxDLa1A1dSRlzW8nziT, Jay mbL34QDB5FptPamlgvX5. Render ONE sample line per top 2–3 candidates to public/audio/inspector/_samples/, then STOP and ask the user to pick by ear before rendering the full set. Check current ElevenLabs docs (Context7 or elevenlabs.io/docs) for exact endpoints you're unsure about — Voice Design endpoints especially are unverified.
- Script text from game-assets.md stays as written; you may only add audio tags.
- Dev shortcuts: #call opens the incoming call, #report opens the report screen (one tap may be needed to unlock audio).

WORKING STYLE:
- Follow tasks.md order. Get the backend curl-tested (task 4.3) before building the screens.
- Pre-rendered MP3s are committed (prod must not need the key for them). Delete _samples/ after the pick.
- After each task group: `npx tsc --noEmit`, then click through in the browser (`npm run dev`; use #call / #report).
- Commit after each task group with a clear message.
- If something forces you to edit a forbidden file, STOP and ask the user instead.

DONE WHEN: every scenario in the two spec files works in the browser, tasks.md is fully ticked, tsc is clean, `git diff main --stat` shows only allowed files, and everything is committed on feat/inspector-start-end. Then report: what works, what's untested, the chosen voice ID, and the exact shared-file lines you added (so Samantha knows).

Start with tasks.md section 1.
```

---

## After the agent finishes

- Listen to the voice samples and pick one when the agent asks.
- Open a PR from `feat/inspector-start-end` to `main`.
- Send Samantha the list of shared-file additions, plus the note that the bible says the inspector is "mid-forties" while his voice now sounds about 60.
