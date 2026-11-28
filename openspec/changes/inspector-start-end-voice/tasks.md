## 1. Setup

- [x] 1.1 Confirm `ELEVEN_LABS_API_KEY` is in `.env` (scripts read it with `--env-file=.env`); add `ELEVEN_LABS_API_KEY: string` to `Env` and an `eleven` flag to `/api/health` in `worker/index.ts` (additions only) (key read from `.env`)
- [x] 1.2 Add `"inspector-audio": "tsx scripts/gen-inspector-audio.ts"` to `package.json` scripts
- [x] 1.3 `screenAtom` default reads `location.hash` (`#call` → `call`, `#report` → `report`) in `src/state.ts`

## 2. Inspector voice

- [x] 2.1 Search the ElevenLabs shared voice library for an older Singaporean male ("uncle") voice; add the top candidates to the account (library search done; Kopi Gao and Roy were compared)
- [x] 2.2 If none fit, generate candidates with Voice Design from the design.md description and save the best (design-2 chosen and saved as Inspector Daryl Tan)
- [x] 2.3 Render one test line per candidate to `public/audio/inspector/_samples/`; user picks; set `INSPECTOR_VOICE_ID` in `src/inspector.ts`; delete samples

## 3. Inspector content and audio

- [x] 3.1 Create `src/inspector.ts`: voice ID, chat copy (§1.2–1.4, §1.6), briefing paragraphs (§2), report ask (§3.1), holding lines (§3.2), fallback verdicts (§3.3), `JudgeResult` type, `reportAtom`, `chatPhaseAtom`
- [x] 3.2 Write `scripts/gen-inspector-audio.ts` (ElevenLabs `eleven_v4` → `public/audio/inspector/<key>.mp3`, skip existing); run it and commit the MP3s (18 clips committed)
- [x] 3.3 Listen to two lines; if audio tags are read aloud, strip them and re-render (no audio tags were used, nothing to strip)

## 4. Backend

- [x] 4.1 `worker/eleven.ts`: `elevenTts` (`eleven_v4_turbo`, stream MP3 through) and `judgeReport` (Scribe `scribe_v3` if a file is sent → OpenAI judge with §5 prompt verbatim → recompute total/pass)
- [x] 4.2 Route `POST /api/eleven/tts` and `POST /api/eleven/report` in `worker/index.ts` (additions only)
- [x] 4.3 Covered by `pnpm test` (node:test, network stubbed): TTS, typed report, Jason, partial, STT upload, failures, verbatim prompt. NOT yet tried against the live ElevenLabs/OpenAI APIs or a real WebM

## 5. Start section

- [x] 5.1 `src/eleven.ts` client helpers: `playInspector(key)`, `speak(text)`, `submitReport(blob | text)`
- [x] 5.2 Start + Lock screens with §1.1 copy
- [x] 5.3 Messages screen: `intro` phase (typing dots, Accept case / Can it wait?, replies) and `post-briefing` phase (§1.4 messages → Case File button)
- [x] 5.4 Call screen: incoming (Answer / Decline → "Sam. Pick up." → ring again), briefing playback with per-paragraph captions, timer, hang-up
- [ ] 5.5 (not run in a browser yet) Run through `#call` and the full start from `Start`

## 6. End section

- [x] 6.1 Report screen: plays `report-ask`, "Your report" + checklist, MediaRecorder record toggle + timer, Finish report, type instead, error + retry; WAV fallback if WebM is rejected
- [x] 6.2 Holding line plays while `/api/eleven/report` runs
- [x] 6.3 Verdict: live `inspector_reply` with captions (fallback MP3 by `verdict_type`), then §1.6 chat with Score N/100, per-element breakdown, transcript, Play again
- [ ] 6.4 (not run in a browser yet) Run through `#report` with correct, partial, wrong-suspect and empty reports

## 7. Wrap up

- [x] 7.1 `npx tsc --noEmit` clean; confirm no edits outside owned files beyond the listed additions (`git diff main --stat`) (typecheck, 19 tests and build pass after merging main)
- [ ] 7.2 Commit and open a PR from `feat/inspector-start-end` to `main`; tell Samantha about the shared-file additions and the inspector age note
