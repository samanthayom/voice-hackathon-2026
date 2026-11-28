## ADDED Requirements

### Requirement: Start screen
The game SHALL open on a title screen showing the case title, a moody AI background, and a single **Start** button. Clicking Start SHALL unlock audio (create/resume the AudioContext) and move to the phone lock screen.

#### Scenario: Player starts the game
- **WHEN** the player clicks Start
- **THEN** the phone lock screen appears with a new-message notification from the inspector

### Requirement: Inspector message thread
The game SHALL show a phone messaging thread where the inspector's `CASE.introMessages` arrive one by one with a typing indicator, ending with a single **Accept** button (no decline option).

#### Scenario: Messages arrive
- **WHEN** the player opens the notification
- **THEN** each intro message appears in sequence with a typing indicator between them, and the Accept button appears after the last message

#### Scenario: Player accepts the case
- **WHEN** the player taps Accept
- **THEN** a final inspector message ("Let me call you now") appears and an incoming-call screen from the inspector follows within ~1.5 s

### Requirement: Scripted inspector call
The incoming call screen SHALL show the inspector's portrait, name and a pulsing answer button. Once answered, the game SHALL play the pre-rendered `CASE.introCall` audio lines in order with synchronized captions. If a pre-rendered file is missing, the game SHALL synthesize that line live via `/api/tts`. The call SHALL end with the inspector saying he is sending the evidence and that the suspects can be interviewed.

#### Scenario: Call plays through
- **WHEN** the player answers the call
- **THEN** each intro line plays with its caption shown, a call timer runs, and when the last line finishes the call ends and the Case File hub opens

#### Scenario: Player skips the call
- **WHEN** the player taps the hang-up button during the call
- **THEN** audio stops and the Case File hub opens
