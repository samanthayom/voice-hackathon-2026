## ADDED Requirements

### Requirement: Report call
The report screen SHALL look like an active phone call with Insp. Daryl Tan. On open it SHALL play the pre-rendered §3.1 line ("Okay, Sam. Talk to me…"), then show the title "Your report", the checklist "Who · Weapon · How · Why", a record toggle with a timer, a `Finish report` button and a `type instead` option.

#### Scenario: Inspector asks for the report
- **WHEN** the report screen opens
- **THEN** the inspector's ask line plays and the record control becomes available

#### Scenario: Direct entry for testing
- **WHEN** the page is opened with `#report`
- **THEN** the report screen is shown without playing the rest of the game

### Requirement: ElevenLabs speech-to-text
Finishing a voice report SHALL upload the recording to `/api/eleven/report`, which SHALL transcribe it with ElevenLabs Scribe. The ElevenLabs key SHALL stay on the server. A typed report SHALL skip transcription.

#### Scenario: Voice report transcribed
- **WHEN** the player records a report and taps Finish report
- **THEN** the server transcribes it and the transcript is shown on the verdict screen

#### Scenario: Empty or failed transcription
- **WHEN** transcription returns no text or fails
- **THEN** the report screen shows an error and lets the player record again or type

### Requirement: Holding line while judging
While the report is being judged, the game SHALL play one of the three pre-rendered §3.2 holding lines at random.

#### Scenario: Waiting for the judge
- **WHEN** the report has been submitted
- **THEN** a holding line plays and a "checking the file" state is shown until the verdict arrives

### Requirement: 100-point judge
The server SHALL score the transcript with OpenAI using the §5 judge prompt verbatim and return its JSON shape plus the transcript. The server SHALL recompute `total` as the sum of the four scores and `pass` as `total >= 70` and `who.score === 40`.

#### Scenario: Correct report
- **WHEN** the report names Priya, peanut butter in the kaya toast, the hidden EpiPen and the co-founder removal
- **THEN** the result has total 100, pass true and verdict_type "correct"

#### Scenario: Wrong suspect
- **WHEN** the report names Jason as the killer
- **THEN** who.score is 0, pass is false and verdict_type is "wrong_suspect"

#### Scenario: Model arithmetic wrong
- **WHEN** the model's total does not equal the sum of the parts
- **THEN** the server returns the recomputed sum

### Requirement: Spoken verdict and post-verdict chat
The verdict SHALL play `inspector_reply` live through ElevenLabs TTS in the inspector's voice with captions, falling back to the pre-rendered §3.3 script for the `verdict_type` if live TTS fails. Then the chat SHALL show the §1.6 messages ("Case closed. Good work, Sam." if passed, otherwise "Case closed. Not the way I wanted.", then "Score: N/100"), the per-element scores and a `Play again` button.

#### Scenario: Verdict spoken
- **WHEN** the judge result arrives
- **THEN** the inspector speaks the reply and the post-verdict chat shows the score out of 100

#### Scenario: Live TTS fails
- **WHEN** the live TTS request fails
- **THEN** the pre-rendered fallback verdict for that verdict type plays instead

#### Scenario: Play again
- **WHEN** the player taps Play again
- **THEN** the game returns to the start screen with the report state cleared
