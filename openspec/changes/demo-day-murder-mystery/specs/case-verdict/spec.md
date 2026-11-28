## ADDED Requirements

### Requirement: Voice report to the inspector
The report screen SHALL look like an active call with the inspector, show the four prompts (Who? Weapon? How? Why?), and offer a record toggle (tap to start, tap to stop) with a live timer. On stop, the recording SHALL be encoded as 24 kHz mono 16-bit WAV and sent to `/api/judge`. A "type instead" text area SHALL also be available.

#### Scenario: Submitting a voice report
- **WHEN** the player records their report and taps stop
- **THEN** a "The inspector is reviewing your report…" state shows while `/api/judge` runs

#### Scenario: Submitting a typed report
- **WHEN** the player types the report and submits
- **THEN** `/api/judge` is called with the text and no transcription happens

### Requirement: LLM judge
`/api/judge` SHALL transcribe audio with Inworld STT (when audio is given), then call OpenAI with the transcript and the hidden `SOLUTION`, and return `{transcript, solved, score, breakdown, debrief}`. A case SHALL count as solved only if the murderer is correct and at least one of weapon or method is correct. The solution SHALL be read server-side.

#### Scenario: Correct accusation
- **WHEN** the report names the correct murderer and the correct weapon
- **THEN** the response has `solved: true` and a score of at least 2

#### Scenario: Wrong murderer
- **WHEN** the report names the wrong suspect
- **THEN** the response has `solved: false` regardless of other answers

#### Scenario: Empty transcript
- **WHEN** transcription returns empty text
- **THEN** the endpoint returns an error message and the report screen lets the player try again

### Requirement: Verdict screen
The verdict screen SHALL show a "CASE SOLVED" or "CASE COLD" stamp animation, the score out of 4, the per-element breakdown with notes, and the transcript. It SHALL play the inspector's debrief via `/api/tts` in the inspector's voice, and offer a **Play Again** button that resets the screen, interviewed flags and verdict (notes are kept).

#### Scenario: Verdict is spoken
- **WHEN** the verdict screen appears
- **THEN** the stamp animates in and the inspector's debrief plays aloud

#### Scenario: Play again
- **WHEN** the player taps Play Again
- **THEN** the game returns to the start screen
