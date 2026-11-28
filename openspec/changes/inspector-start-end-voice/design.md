## Context

Collaborative hackathon build. Samantha owns the investigation middle (Hub, Interview, evidence/suspects in `case.ts`); Brendan owns the start and end, which are both phone moments with Inspector Daryl Tan. Source of truth for copy and scripts: `story/game-assets.md` §1 (flow copy), §2 (briefing), §3 (closing scripts), §5 (judge prompt). The story bible wins on facts. Work happens on `feat/inspector-start-end` off `main`, and must merge cleanly with Samantha's branch.

## Goals / Non-Goals

**Goals:**
- Start and end sections fully playable and testable in isolation (`#call`, `#report`).
- All inspector speech on ElevenLabs; report STT on ElevenLabs Scribe.
- Zero merge conflicts with Samantha's branch.

**Non-Goals:**
- Hub/Interview/case-file changes, suspect voices, the investigation layout (Samantha).
- Live voice-to-voice with the inspector (he's scripted; only the verdict is generated).
- Leaving the phone UI in these sections — start and end stay phone-styled.

## Decisions

### File ownership to avoid conflicts
- All inspector content (chat copy, briefing lines, report prompt, holding lines, fallback verdicts, voice ID) lives in **new** `src/inspector.ts`. `Call.tsx` and `Report.tsx` stop reading `CASE.introCall` / `CASE.inspector`.
- Client helpers in **new** `src/eleven.ts` (`speak(text)` → plays live TTS, `judgeReport(blob | text)`), not in shared `api.ts`.
- Worker handlers in **new** `worker/eleven.ts` (`elevenTts`, `judgeReport`). `worker/index.ts` gets only added lines: one import, `ELEVEN_LABS_API_KEY: string` in `Env`, two route lines, one health flag.
- Judge result type and its atom (`reportAtom`) live in `src/inspector.ts`, so shared `types.ts`/`state.ts` types aren't edited. The only `state.ts` change is the `screenAtom` default reading `location.hash`.
- **Alternative:** editing `api.ts` / `types.ts` / existing `/api/judge` — rejected, those are likeliest to collide.

### Routes
| Route | In | Out |
|---|---|---|
| `POST /api/eleven/tts` | `{text}` | `audio/mpeg` bytes (streamed through) |
| `POST /api/eleven/report` | multipart `file` (audio) **or** JSON `{text}` | `{transcript, ...JudgeResult}` |

- TTS: `POST https://api.elevenlabs.io/v1/text-to-speech/{INSPECTOR_VOICE_ID}?output_format=mp3_44100_128`, header `xi-api-key`, body `{text, model_id: "eleven_v4_turbo"}` for live (~100 ms). Response is raw MP3; the Worker passes the body through.
- STT: `POST https://api.elevenlabs.io/v1/speech-to-text`, multipart `model_id=scribe_v3`, `file=<blob>`. Transcript at `.text`.
- Judge: OpenAI chat completions `gpt-4.1-mini`, `response_format: json_object`, system prompt = Samantha's §5 prompt **verbatim**, with `{{PLAYER_REPORT}}` replaced. Server recomputes `total = who+weapon+how+why` and `pass = total >= 70 && who.score === 40` (don't trust the model's arithmetic).
- The existing Inworld `/api/judge` and `/api/tts` stay in place, unused by these screens (no deletion, so no conflicts).

### JudgeResult (Samantha's §5 output shape)
```ts
type Part = { score: number; player_said: string; reason: string };
type JudgeResult = { who: Part; weapon: Part; how: Part; why: Part; total: number; pass: boolean;
  verdict_type: "correct" | "partial" | "wrong_suspect" | "accident_or_none" | "no_answer";
  missed_points: string[]; inspector_reply: string; transcript: string };
```

### Pre-rendered vs live audio
- `scripts/gen-inspector-audio.ts` (`npm run inspector-audio`, run with `tsx`) renders every fixed line with `model_id: "eleven_v4"` (best quality, supports audio tags like `[deadpan]`, `[sighs]`) to `public/audio/inspector/<key>.mp3`, skipping files that exist. Files are committed so prod needs no build-time key.
  - `briefing-01..NN` (one file per paragraph of §2, so captions sync per paragraph)
  - `report-ask` (§3.1), `hold-1..3` (§3.2), `verdict-correct|partial|wrong_suspect|accident_or_none|no_answer` (§3.3 fallbacks; `partial` without the `[missed points]` slot)
- Live: only `inspector_reply` via `/api/eleven/tts`. If it fails, play the pre-rendered fallback for `verdict_type`. If the judge fails entirely, show an error with Retry and the typed fallback.

### Recording
- `MediaRecorder` on the mic stream, `audio/webm;codecs=opus` (Chrome) / `audio/mp4` (Safari) — first supported via `MediaRecorder.isTypeSupported`. Upload the Blob as multipart. Scribe accepts "all major audio formats"; **verify WebM in the first test**. Fallback: reuse the existing `Mic` + `wavB64` WAV path from `src/audio.ts`.
- Typed report fallback (`type instead`) sends `{text}` and skips STT.

### Inspector voice: Singaporean kopitiam uncle, ~60
1. Search the voice library: `GET https://api.elevenlabs.io/v1/shared-voices?search=singapore&gender=male&age=old` (also try "uncle", "singlish", "hokkien", "malaysian chinese"). Add the best one to the account (`POST /v1/voices/add/{public_owner_id}/{voice_id}`).
2. If nothing fits, use **Voice Design**: description like "A 60-year-old Singaporean Chinese man, a kopitiam uncle, gravelly warm voice, Singlish cadence, unhurried, dry humour, speaks clear English with a Singaporean accent". Generate previews, pick one, save it (endpoint: ElevenLabs text-to-voice design + create — check the docs at implementation time, unverified).
3. Render one test line with the top 2–3 candidates into `public/audio/inspector/_samples/` for Brendan to choose by ear; delete samples after. The chosen ID goes into `INSPECTOR_VOICE_ID` in `src/inspector.ts` (and is read by the worker via an import).
- Known starting candidates (third-party listing, unverified, mid-age not uncle): Mun `owsLoyJNU4K7ctU6NF7F`, Lim `aFxDLa1A1dSRlzW8nziT`, Jay `mbL34QDB5FptPamlgvX5`.
- Script tweak allowed: §2/§3 text stays as written. Add audio tags only (e.g. `[deadpan]`) and a light "lah" where the script already has one.

### Flow (screens)
1. `start` — §1.1 title, tagline, Start (unlocks audio).
2. `lock` — notification from "Insp. Daryl Tan".
3. `messages` (phase `intro`) — §1.2 two messages with typing dots → buttons `Accept case` / `Can it wait?` → matching reply → `call`.
4. `call` — incoming (§1.3): `Answer` / `Decline`. Decline → back to chat showing "Sam. Pick up." → rings again after ~2 s. Answer → play `briefing-*` sequentially with captions + timer; hang-up skips.
5. `messages` (phase `post-briefing`) — §1.4 four messages → button to open the Case File → `hub` (Samantha's).
6. `report` — reached from Samantha's "Complete investigation" (`setScreen("report")`) or `#report`. Plays `report-ask`, shows "Your report" + checklist "Who · Weapon · How · Why", record toggle + timer, `Finish report`, `type instead`.
7. On submit: play a random `hold-*` while the request runs; then `verdict`.
8. `verdict` — phone call continues: plays `inspector_reply`, shows captions of it; then the §1.6 chat ("Case closed. Good work, Sam." / "Not the way I wanted." + "Score: N/100") with per-element breakdown and `Play again` (→ `start`, resets report state).
- The messages phase is a small atom in `src/inspector.ts` (`chatPhaseAtom`), not a new shared screen.

## Risks / Trade-offs

- [Scribe rejects WebM] → WAV fallback from existing `audio.ts`.
- [No good "uncle" library voice] → Voice Design; if that API is unavailable on our plan, best SG library voice with `stability` lowered and `speed` ~0.9.
- [`eleven_v4` tag behaviour differs from v3 docs] → test one line first; strip tags if they're read aloud.
- [Samantha's Hub has no "Complete investigation" yet] → `#report` hash and the existing Report tab button both route to `report`.
- [Worker body limit for audio upload] → a 60–90 s Opus report is well under 1 MB.
- [Shared-file edits still collide] → keep them to pure additions; whoever merges second resolves in seconds.

## Migration Plan

Merge `feat/inspector-start-end` into `main` via PR after both sections pass a manual run-through. Add `ELEVEN_LABS_API_KEY` to the Sites secrets before deploying.

## Open Questions

- Final inspector voice (Brendan picks by ear from samples).
- Inspector's age in the story bible (mid-forties vs ~60 voice) — Samantha to decide.
