# Suspect Calls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Interview screen into a one-shot, 3-minute, open-mic voice call with the real Priya Nair and Jason Lim.

**Architecture:** The Worker gains a signed session cookie recording called suspects; `/api/token` refuses a second call and sets the cookie only after a successful mint. The browser keeps talking to Inworld Realtime directly, now with VAD-driven replies, a scripted greeting via `response.create` instructions, and a hidden `system` item at 30 s left.

**Tech Stack:** React 19 + Jotai, Tailwind v4, Cloudflare Worker, Inworld Realtime (OpenAI-compatible), pnpm 12, `tsx --test` (node:test) for Worker logic.

**Spec:** `docs/superpowers/specs/2026-11-28-suspect-calls-design.md`

## Global Constraints

- `story/story-bible.md` wins; prompts in code match `story/game-assets.md` §4 as updated in Task 6.
- Nobody confesses. Ever.
- Call screen: portrait, name, role, timer, hang-up, minimal status. No transcript, captions, chips, evidence, typing.
- `INWORLD_API_KEY_REALTIME` only for voice; no fallback.
- Don't relax pnpm's minimum-release-age policy.
- Use Tailwind token classes (DESIGN.md), one brass primary CTA per screen.
- Verified live 2026-11-28: `response.create` with `response.instructions` speaks a verbatim greeting; a `conversation.item.create` with `role: "system"` steers the next reply without being read aloud.
- Voices (Inworld catalogue has no gender field; picked by name/description): Priya `Shu` ("poised, graceful, unhurried Singaporean English"), Jason `Wei` ("confident, conversational, decisive Singaporean English").

## Review Focus

1. Second call via refresh/new tab → `/api/token` returns 409 and the card shows `Call ended · No calls left`. (Task 2 tests.)
2. Tampered cookie → treated as no calls made, never as a crash. (Task 2 test.)
3. Mic denied → call not spent, clear message, back to Suspects. (Task 5 manual check.)
4. Leaving the call screen any way (timer, hang-up, drop) → mic, socket and audio all stop. (Task 5 manual check.)
5. Unknown `suspectId` → 400, no cookie change. (Task 2 test.)

---

### Task 1: Dependencies install under the release-age policy

**Files:** Modify `package.json`, `pnpm-lock.yaml`; Create `pnpm-workspace.yaml`

- [x] Pin `wrangler` to `4.168.0`, `@cloudflare/workers-types` to `5.20261127.1`; regenerate lockfile.
- [x] Move build allowlist from `package.json` `pnpm.onlyBuiltDependencies` to `pnpm-workspace.yaml` `allowBuilds` (pnpm 12 ignores the old field).
- [x] `pnpm install && pnpm typecheck` passes; `pnpm dev` → `/api/health` all true, `/api/token` returns a token.
- [ ] Commit `chore: pin Cloudflare deps to pass pnpm release-age policy`.

### Task 2: One call per suspect (Worker)

**Files:** Create `worker/calls.ts`, `scripts/calls.test.ts`; Modify `worker/index.ts`, `package.json` (script `"test": "tsx --test scripts/*.test.ts"`)

**Interfaces — Produces:**
- `COOKIE = "ddm_calls"`
- `readCalls(cookieHeader: string | null, secret: string): Promise<string[]>` — `[]` on missing/invalid signature.
- `callsCookie(ids: string[], secret: string, secure: boolean): Promise<string>` — full `Set-Cookie` value: `ddm_calls=<ids comma-joined, URI-encoded>.<base64url HMAC-SHA256>; Path=/; HttpOnly; SameSite=Lax` (+ `; Secure` when `secure`). No Max-Age (session cookie).
- `clearCookie(secure: boolean): string` — same attributes with `Max-Age=0`.
- Routes: `POST /api/token {suspectId}` → 400 unknown id / 409 `{error:"You've already called <Name>."}` / 200 `{token}` + Set-Cookie; `GET /api/calls` → `{called: string[]}`; `POST /api/reset` → `{ok:true}` + cleared cookie. Known ids come from `CASE.suspects` (add `src/case.ts` to `tsconfig.worker.json` include).

- [ ] **Tests** in `scripts/calls.test.ts`: round-trip (`callsCookie(["priya"])` → `readCalls` → `["priya"]`); tampered ids (`priya,jason` with priya-only signature) → `[]`; wrong secret → `[]`; missing header → `[]`; `clearCookie` contains `Max-Age=0`; `Secure` only when `secure=true`.
- [ ] Run `pnpm test` → fails (module missing). Implement with `crypto.subtle` HMAC. Run → pass.
- [ ] Wire routes; mint first, set cookie only on success. Secret = `env.INWORLD_API_KEY_REALTIME`; `secure = url.protocol === "https:"`.
- [ ] Curl check on dev: token priya 200 + cookie; again with cookie 409; `/api/calls` lists priya; reset clears; `{suspectId:"bob"}` 400.
- [ ] Commit `feat: server enforces one call per suspect`.

### Task 3: Real suspects

**Files:** Modify `src/types.ts`, `src/case.ts`; Create `public/img/priya.png`, `public/img/jason.png` (copied from `output/imagegen/demo-day/portrait-*.png`)

**Interfaces — Produces:** `Suspect` loses `openers`, gains `oneLiner: string`, `greeting: string`, `lastCallHint: string` (hidden system note text sent at 30 s). Suspects `{id:"priya"}`, `{id:"jason"}` with `name`, `role` ("Co-founder and CTO, VoxLoop" / "Lead investor, Banyan Peak Ventures"), `oneLiner` per game-assets §1.5, `greeting` per §4, `voice` (`Shu` / `Wei`), `prompt` = §4.2 / §4.3 text with the no-confession change. Evidence, inspector etc. untouched.

- [ ] `lastCallHint` text: tells the suspect the detective is about to hang up and, staying in character and never mentioning time or the call ending, to let slip one more obvious clue in their next reply (Priya: a detail she hasn't been confronted with, e.g. not taking a Grab back / the side door not logging exits; never a confession. Jason: urge the detective to ask Priya why her laptop was still on her desk at eleven).
- [ ] `pnpm typecheck` passes after Task 5 removes `openers` use (do Tasks 3–5 then typecheck).
- [ ] Commit with Task 5.

### Task 4: Open-mic Realtime

**Files:** Modify `src/realtime.ts`

**Interfaces — Produces:** `Realtime.connect(token, {instructions, voice, model?}, handlers)` (same); `turn_detection: {type:"semantic_vad", eagerness:"medium", create_response:true, interrupt_response:true}`; transcription removed; new `say(text: string)` (response.create with `instructions: 'Say exactly this and nothing else: "<text>"'`); new `nudge(text: string)` (system-role `conversation.item.create`, no response.create). Remove `clearAudio`, `commitAndRespond`, `sendText`, `cancel`, `onAssistantText`, `onUserText`. Keep `onSpeechStart` (client stops `Player` = barge-in), `onResponseStart/Done`, `onError`, `onClose` (now called on unexpected close after connect).

- [ ] Commit with Task 5.

### Task 5: Call screen + Suspects tab

**Files:** Modify `src/screens/Interview.tsx` (rewrite), `src/screens/Hub.tsx` (SuspectsTab), `src/api.ts`, `src/screens/Verdict.tsx` (playAgain), `src/main.tsx` (`?reset`), `src/state.ts` if needed.

**Interfaces — Consumes:** Task 2 routes, Task 3 fields, Task 4 `say`/`nudge`. **Produces:** `getToken(suspectId)`, `getCalls(): Promise<string[]>`, `resetCalls(): Promise<void>` in `api.ts`; `CALL_SECONDS = 180`, `WARN_AT = 30`.

- [ ] SuspectsTab: on mount `getCalls()` → `interviewedAtom`. Card: portrait, role, name, `"oneLiner"`, button `Call <First>`; when called: disabled `Call ended · No calls left`. Tap → pop-up "You only get one call with <Name>. Ready?" `Call now` (calls `unlockAudio()`, sets active, screen `interview`) / `Not yet`.
- [ ] Interview flow: status `mic` → `Mic.start()`; failure → "Microphone needed for the call." + Back (call not spent). Then `getToken(id)`; 409 → mark interviewed, back to hub; other error → message + Back (not spent). On token success mark interviewed immediately. Connect; fail/drop → "Line dropped" 2 s → hub. Connected → `say(greeting)`, start 3:00 countdown, stream mic continuously, `onSpeechStart` → `player.stop()`.
- [ ] Layout: full-height portrait, gradient, role + name, `m:ss` timer, speaking ring/`Waveform`, status line, red hang-up (`btnDanger`, `phone` icon rotated). At 30 s: banner "30 seconds left on this call." + `nudge(lastCallHint)`. At 0: end. Hang-up → confirm "End call? You can't call <First> again." End → cleanup (socket, mic, player, timers) → "Call ended" 1.5 s → hub Suspects tab. Cleanup also on unmount.
- [ ] Verdict `playAgain` and `?reset` on load: `resetCalls()`, clear `interviewedAtom`; `?reset` removed via `history.replaceState`.
- [ ] `pnpm typecheck && pnpm test && pnpm build` pass. Browser check on `pnpm dev`: hub cards, pop-up, call connects, greeting audible, timer counts, hang-up, card locked, refresh still locked, `?reset` unlocks.
- [ ] Commit `feat: one-shot 3-minute open-mic suspect calls with Priya and Jason`.

### Task 6: Docs

**Files:** Modify `story/story-bible.md` (§5, §6A layers table, §11), `story/game-assets.md` (header ref, Setup, §1.5 During a call, §4.1, §4.2 CONFESSION + greeting note, §4.3 voice, voice lines), `CONTEXT.md` (glossary: Interview/Call, drop Push-to-talk & Present rows, status table).

- [ ] No-confession rule, near-admission line "He took everything I built. Whatever happened to him, he wasn't going to stand on that stage and erase me.", last-30-seconds clue, pure-voice open-mic call, voices with descriptions + names, `mystery-2-demo-day.md` → `story-bible.md`.
- [ ] Prompts in `src/case.ts` match the updated §4 text.
- [ ] Commit `docs: pure-voice calls, no confessions, suspect voices`.

### Task 7: Ship

- [ ] `pnpm typecheck && pnpm test && pnpm build` green.
- [ ] Merge `worktree-suspect-interviews` into `main` (fast-forward or merge after `git fetch`), `git push origin main`.
