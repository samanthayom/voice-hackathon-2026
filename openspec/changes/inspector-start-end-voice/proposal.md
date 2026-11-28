## Why

The game's opening (inspector briefing) and ending (report + verdict) are the two moments every player and judge sees, and they're scripted around Inspector Daryl Tan. They currently use placeholder copy, a British Inworld voice, Inworld STT and a 4-point judge. Samantha's story (`story/story-bible.md`, `story/game-assets.md`) now defines the real scripts, flow copy and a 100-point judge. Brendan owns these two sections, built on ElevenLabs, on a feature branch that doesn't collide with Samantha's investigation work (Hub, Interview, `case.ts`).

## What Changes

- **Start section:** Start → Lock → inspector chat (`Accept case` / `Can it wait?`) → incoming call (`Answer` / `Decline` → "Sam. Pick up." → rings again) → pre-rendered ElevenLabs briefing with captions → post-briefing chat (4 messages) → Case File. All copy from `game-assets.md` §1.1–1.4, §2.
- **End section:** Report call → inspector asks for the report (pre-rendered) → player speaks → ElevenLabs Scribe STT → holding line plays while the OpenAI judge scores (Samantha's §5 prompt verbatim, 100 points) → inspector speaks `inspector_reply` live via ElevenLabs → post-verdict chat with score and `Play again` (§1.6, §3).
- **Inspector voice:** a ~60-year-old Singaporean kopitiam "uncle" voice on ElevenLabs (library voice or Voice Design), replacing Inworld `Clive`.
- **Assets:** new script pre-renders every fixed inspector line to `public/audio/inspector/*.mp3` (committed).
- **Dev shortcut:** `#call` / `#report` URL hash jumps straight to each section for repeat testing.
- Inworld TTS/STT is no longer used by these sections. Inworld Realtime for suspects is untouched.

## Capabilities

### New Capabilities
- `inspector-briefing`: the start section — chat, call, pre-rendered ElevenLabs briefing, post-briefing chat.
- `inspector-report`: the end section — report call, ElevenLabs STT, 100-point judge, live ElevenLabs verdict, post-verdict chat.

### Modified Capabilities
- (none — `openspec/specs/` is empty; the earlier `demo-day-murder-mystery` change's `phone-intro` / `case-verdict` behaviour is superseded by these two for this section)

## Impact

- **Owned files (edit freely):** `src/screens/{Start,Lock,Messages,Call,Report,Verdict}.tsx`, `src/solution.ts`, new `src/inspector.ts`, new `src/eleven.ts` (client helpers), new `worker/eleven.ts`, new `scripts/gen-inspector-audio.ts`, `public/audio/inspector/**`.
- **Shared files (add lines only, never edit existing):** `worker/index.ts` (import + route lines, `ELEVEN_LABS_API_KEY` in `Env`), `src/state.ts` (hash default for `screenAtom`), `package.json` (one script).
- **Not touched:** `Hub.tsx`, `Interview.tsx`, `case.ts`, `realtime.ts`, `types.ts`, `api.ts`, `App.tsx`, `ui.tsx`, `styles.css`.
- **Secrets:** `ELEVEN_LABS_API_KEY` (already in `.env`; copy into `.dev.vars` locally; add as a Sites secret in prod). `OPENAI_API_KEY` for the judge.
- **Story note for Samantha:** the bible says Daryl Tan is "mid-forties"; his voice will now sound ~60. Suggest updating the bible's age.
