# Suspect Calls: Design

Date: 2026-11-28. Branch: `worktree-suspect-interviews`.

## Intent

The suspect interview is the heart of Demo Day. It should feel like a real phone/video call with the camera off: you tap Call, the suspect picks up and talks, you talk back freely, and the clock is ticking. You get one shot per suspect, so the player has to read the case file first and hit the suspect with facts.

Today the Interview screen is a chat-style tool (push-to-talk, transcript, evidence buttons, typing box, placeholder suspects). This work turns it into that call, driven by the real story in `story/`.

## Sources of truth

- `story/story-bible.md` wins over everything. `story/game-assets.md` section 4 holds the suspect prompts and greetings.
- Both docs get updated as part of this work (see "Doc updates"). Prompts in code must match the updated docs.

## Goals

1. Two real suspects, **Priya Nair** and **Jason Lim**, with prompts and greetings from `game-assets.md` §4 (as updated below).
2. A call screen that is portrait + audio only: suspect photo, name, role, a 3:00 countdown, a hang-up button. Nothing else.
3. Open mic, free conversation. No push-to-talk, no typing, no evidence picker, no suggested-question chips, no captions/transcript.
4. 3-minute limit per call. Warning at 30 seconds left. Auto-hang-up at 0:00.
5. One call per suspect, enforced by the server so a refresh or new tab can't get a second call.
6. Nobody confesses. Ever.

## Non-goals

- The rest of the game (evidence, inspector, messages, judge, solution, intro call, portraits for the other screens) stays as placeholder. Only the suspects in `src/case.ts` change. The user confirmed this scope knowing the placeholder case file doesn't contain the real key facts, so the full game isn't winnable after this work. Success means the two calls and their experience work end to end; test them by stating the key facts from `story-bible.md` §8 directly.
- No database, accounts, or Durable Objects.
- No protection against a determined cheater (private window, clearing cookies, holding the WebSocket open by hand). Hackathon-grade.
- No live captions or saved transcript.

## Anti-goals (fails even if it "works")

- A suspect says "I did it" or otherwise confesses.
- Anything on the call screen besides portrait, name/role, timer, hang-up (and minimal status like "Connecting…" / "Call ended").
- A suspect reveals a layer of truth from a vague accusation or fishing question.
- A suspect mentions something they couldn't know, or invents facts.

## The player's experience

1. **Suspects tab.** Cards per `game-assets.md` §1.5: name, role, one-liner, button `Call Priya` / `Call Jason`. After a call: `Call ended · No calls left`, button disabled.
2. **Pop-up.** "You only get one call with [name]. Ready?" Buttons `Call now` / `Not yet`.
3. **`Call now`.** Browser asks the server for a call. Server marks that suspect used and returns a session token. From this moment the call is spent, whatever happens next.
4. **Connecting.** Portrait shows, status "Calling…/Connecting…". (Mic permission was already requested before step 3; see "Server: one call per suspect".)
5. **Suspect picks up** and speaks their greeting first:
   - Priya: "Hello. This is Priya. The police said you'd call."
   - Jason: "Hello, Jason here! You're the detective, right? Terrible, terrible thing. Anything you need, bro."
   The 3:00 countdown starts when the call connects (my call).
6. **Conversation.** Open mic. The suspect replies when Sam stops talking. Sam can interrupt the suspect (barge-in). A subtle "speaking" cue on the portrait (ring/pulse, existing `Waveform` is fine) is allowed; no text.
7. **30 seconds left.** On-screen notice: "30 seconds left on this call." At the same moment the app sends the suspect a hidden instruction that time is nearly up, so they drop one more obvious clue (see "Last-30-seconds clue").
8. **0:00.** Call ends automatically: audio stops, mic stops, socket closes, short "Call ended" state, back to the Suspects tab.
9. **Hang up early.** Red hang-up button. Confirm: "End call? You can't call [name] again." (my call). Then same as 0:00.
10. **Failure.** If the connection fails or drops at any point after `Call now`, the call is used up. Show "Line dropped" briefly and return to the Suspects tab. No retry.

## Suspect behaviour

Prompts are `game-assets.md` §4.2 and §4.3, with these changes:

**No confessions.** Priya's CONFESSION section is replaced. When Sam has stated all three key facts (The Kaya Toast, The Access Log, The Email to the Lawyer) in the call, Priya gives her strongest near-admission: cold, bitter, very close to the truth, an obvious hint, but never an admission of killing him. Her line "He took everything I built. I just made him supper." is too close to a confession; replace it with something like: "He took everything I built. Whatever happened to him, he wasn't going to stand on that stage and erase me." She still never admits hiding the EpiPen or spiking the toast. Jason is unchanged (already never confesses). All "confess" rules in the prompts become "never confess to the murder, under any pressure".

**Last-30-seconds clue** (draft lines; my call, adjust freely):
- Priya: lets one detail slip that she hasn't been confronted with yet, without admitting anything. E.g. if the Access Log isn't unlocked: "I didn't take a Grab back, if that's what you're asking." If it is: "Nobody checks who leaves by the side door, detective." Then shuts down.
- Jason: points at Priya harder: "Bro, I'm telling you, ask Priya why her laptop was still on her desk at eleven. She never leaves it."
The hidden instruction should be phrased so the suspect stays in character and never mentions a timer or the game.

The last-30-seconds clue is the one deliberate exception to the unlock rules (my call, following "in the last 30 seconds they give more of a clue"): it may hand over one detail that would normally need a key fact, such as Jason's laptop clue. It still never amounts to a confession.

**Unlock rules are otherwise unchanged:** layers open only when Sam states the key fact; vague accusations and fishing get denials; any order.

## Voices

Inworld voices are chosen by a voice name from Inworld's catalogue (the placeholders use "Ashley", "Timothy"). The Standard key (`INWORLD_API_KEY`) can list the catalogue with each voice's gender, language/accent and description. The builder picks from that list:

- **Priya:** female, Asian if available (Singaporean/Indian/Southeast Asian English accent ideal, neutral otherwise), early 30s. Calm, measured, slightly flat, tired, precise. Short exact sentences.
- **Jason:** male, Asian if available (Singaporean/Chinese/Southeast Asian English accent ideal), mid-40s. Big, booming, fast, salesy, charming; gets faster and higher when nervous.

Record the chosen voice name next to each description in `game-assets.md` §4.

## Server: one call per suspect

- `POST /api/token` takes `{ suspectId }`. It reads a signed cookie listing already-called suspect ids.
  - If `suspectId` is in it: `409` with a message ("You've already called [name]."). The client shows the card as `Call ended · No calls left`.
  - Otherwise: mint the Inworld session token with `INWORLD_API_KEY_REALTIME` (as today), add `suspectId` to the cookie, return `{ token }`.
- The cookie is HttpOnly, SameSite=Lax, signed with HMAC so it can't be edited by hand. Signing key: `INWORLD_API_KEY_REALTIME` (my call; avoids adding a new secret).
- The cookie is a session cookie (no Max-Age): it survives refreshes and new tabs, and clears when the browser closes (my call). Start / "Accept case" do NOT reset it.
- Demo recovery: opening the app with `?reset` calls `/api/reset` and clears client state (my call), so a presenter can unlock both calls before going on stage.
- Order of operations (my call): the browser gets mic permission **before** calling `/api/token`. The server sets the cookie only after Inworld successfully mints the token. So a denied mic or a server-side token failure does not cost the call; anything that fails after the token is returned does.
- `GET /api/calls` (or include in `/api/health`; builder's call) returns the called ids so the Suspects tab shows the right state after a refresh.
- `POST /api/reset` clears the cookie. `Play again` calls it, and also clears the client's `interviewedAtom`.
- The 3-minute limit is enforced in the browser only. The server can't close the browser↔Inworld socket; that's accepted.

## Realtime session changes (`src/realtime.ts`)

- Turn detection: VAD creates responses itself (`create_response: true`, `interrupt_response: true`). Drop the push-to-talk commit/`response.create` path, the text path and `sendText` presenting.
- After the session is ready, trigger the greeting (e.g. `response.create` with an instruction to say the greeting verbatim). Builder's call on mechanism.
- Hidden 30-seconds note: send as a system/developer conversation item or a `session.update` instruction append, whichever Inworld honours; verify it doesn't get spoken back literally.
- Mic streams continuously for the whole call (echo cancellation stays on). The `Player` must stop on barge-in.
- Transcription can be turned off since nothing is displayed (builder's call; harmless to leave on).

## Data shape changes

- `Suspect.openers` goes away. Add `greeting`, `oneLiner` (card), `lastCallHint` (or the 30-second instruction text). Keep `prompt`, `voice`, `image`.
- Portraits: use `output/imagegen/demo-day/portrait-priya-nair.png` and `portrait-jason-lim.png` (copy into `public/img/`).
- Suspect ids: `priya`, `jason`.

## Doc updates (part of this work)

- `story/story-bible.md`: §1 ("The case in one line" unaffected), §5 (no confession; strongest near-admission after the three facts; last-30-seconds clue), §6A layers table (replace the "Confesses" row), §6B (unchanged), §11 rules ("nobody ever confesses").
- `story/game-assets.md`: Setup (pure voice, open mic, no typing, no evidence, 3-minute limit, one call), §1.5 "During a call" (portrait, name, timer, hang-up; no captions), §4.1, §4.2 Priya prompt CONFESSION section, voice descriptions and chosen names for both suspects. Fix the stale reference `mystery-2-demo-day.md` → `story-bible.md`.
- `CONTEXT.md` glossary: "Push-to-talk" and "Present (evidence)" rows are obsolete; update "Interview" to describe the call.
- The judge prompt and verdict scripts are out of scope (placeholder), but the bible's verdict text that says Priya "confessed" (if any) should not be contradicted.

## Constraints

- Stack stays: React + Jotai SPA, Cloudflare Worker, Tailwind v4 tokens (see `DESIGN.md`), pnpm.
- Browser connects to Inworld Realtime directly with a session token (existing pattern).
- `INWORLD_API_KEY_REALTIME` for voice; no fallback to the Standard key.
- Dependencies: pnpm's minimum-release-age policy currently rejects `wrangler@4.169.0`, `miniflare@5.20261127.0-beta`, `@cloudflare/workers-utils@0.58.0`, `@cloudflare/workers-types@5.20261128.1`. Pin those back to their previous releases (or wait until the cutoff passes). Do not relax the policy.

## Left to the builder

- Exact visual layout of the call screen within `DESIGN.md` rules.
- Greeting and hidden-note mechanics against Inworld's actual protocol.
- Whether called-ids come from a dedicated endpoint or `/api/health`.
- Exact voice names after checking the catalogue.
- Wording polish of the near-admission and last-30-seconds lines, staying inside the anti-goals.
