## ADDED Requirements

### Requirement: Live voice session per suspect
Opening an interview SHALL fetch a session token from `/api/token`, open an Inworld Realtime WebSocket from the browser, and configure the session with the suspect's prompt, voice, the fast LLM constant and the fast TTS model. The API key SHALL never be sent to the browser.

#### Scenario: Interview connects
- **WHEN** the interview screen opens
- **THEN** a "Connecting…" state shows, then the suspect's portrait and a ready push-to-talk button appear once the session is configured

#### Scenario: Connection fails
- **WHEN** the token request or WebSocket fails
- **THEN** an error message with a Retry button is shown and the text fallback remains usable after retry succeeds

### Requirement: Push-to-talk
The interview SHALL use a hold-to-talk button (mouse, touch and spacebar). Mic audio SHALL be sent to the session only while held. On release, the game SHALL commit the audio and request a response. Pressing the button while the suspect is speaking SHALL stop the suspect's playback.

#### Scenario: Asking a question by voice
- **WHEN** the player holds the button, speaks, and releases
- **THEN** the suspect answers aloud in their voice within a few seconds, and a speaking indicator animates on their portrait

#### Scenario: Interrupting the suspect
- **WHEN** the player presses the button while the suspect is talking
- **THEN** the suspect's audio stops immediately

### Requirement: Present evidence
The interview screen SHALL show an evidence tray. Tapping an evidence item SHALL inject a message telling the suspect the detective is presenting that evidence (name + description) and request a response.

#### Scenario: Presenting evidence
- **WHEN** the player taps an evidence item in the tray
- **THEN** a "You presented: NAME" bubble appears and the suspect responds aloud to that evidence

### Requirement: Starter questions and text fallback
The interview SHALL show the suspect's `openers` as tappable chips and a text input. Tapping a chip or submitting text SHALL send it as the detective's message and request a response.

#### Scenario: Typed question
- **WHEN** the player types a question and presses Enter
- **THEN** the suspect answers aloud

### Requirement: Ending the interview
The interview SHALL have an **End Interview** button that closes the WebSocket, stops the mic and playback, marks the suspect as interviewed, and returns to the Suspects tab.

#### Scenario: Leaving the interview
- **WHEN** the player taps End Interview
- **THEN** the session closes, the mic indicator turns off, and the hub shows the suspect as Interviewed
