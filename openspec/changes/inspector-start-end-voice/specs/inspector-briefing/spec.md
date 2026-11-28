## ADDED Requirements

### Requirement: Start and lock screens
The game SHALL open on a start screen showing "DEMO DAY", the tagline "A founder is dead. Demo Day is in 14 hours. Someone's lying." and a `Start` button. Start SHALL unlock audio and show the phone lock screen with a notification from "Insp. Daryl Tan".

#### Scenario: Starting the game
- **WHEN** the player taps Start
- **THEN** the lock screen shows a new-message notification from Insp. Daryl Tan

### Requirement: Inspector chat with two choices
The chat SHALL show contact "Insp. Daryl Tan · Singapore Police Force" and deliver the two §1.2 messages with a typing indicator, then offer `Accept case` and `Can it wait?`. Each choice SHALL show its scripted reply and then lead to the incoming call.

#### Scenario: Accepting the case
- **WHEN** the player taps Accept case
- **THEN** "Okay, sweet. I'm calling you right now." appears and the incoming call follows

#### Scenario: Asking to wait
- **WHEN** the player taps Can it wait?
- **THEN** "It cannot wait lah. Calling you now." appears and the incoming call follows

### Requirement: Incoming call with decline loop
The incoming call screen SHALL show "Insp. Daryl Tan", "Incoming call…", and `Answer` / `Decline`. Declining SHALL show the message "Sam. Pick up." and ring again.

#### Scenario: Declining the call
- **WHEN** the player taps Decline
- **THEN** the chat shows "Sam. Pick up." and the incoming call screen returns within about 2 seconds

### Requirement: Pre-rendered ElevenLabs briefing
Answering SHALL play the §2 briefing as pre-rendered ElevenLabs MP3 files in the Singaporean uncle inspector voice, one per paragraph, with that paragraph shown as a caption and a running call timer. The briefing SHALL NOT depend on any live API call. A hang-up button SHALL stop playback and continue the flow.

#### Scenario: Briefing plays
- **WHEN** the player answers the call
- **THEN** each briefing paragraph plays in order with its caption, and the post-briefing chat opens when the last one ends

#### Scenario: Audio file missing
- **WHEN** a briefing MP3 fails to load
- **THEN** its caption stays on screen for a reading-time delay and the briefing continues

### Requirement: Post-briefing chat
After the call, the chat SHALL deliver the four §1.4 messages and then offer a button that opens the Case File.

#### Scenario: Opening the case file
- **WHEN** the last post-briefing message has appeared and the player taps the button
- **THEN** the Case File hub opens

### Requirement: Direct entry for testing
Loading the page with `#call` SHALL start at the incoming call screen (after a tap to unlock audio).

#### Scenario: Jumping to the briefing
- **WHEN** the page is opened with `#call`
- **THEN** the incoming call screen is shown without going through start, lock or chat
