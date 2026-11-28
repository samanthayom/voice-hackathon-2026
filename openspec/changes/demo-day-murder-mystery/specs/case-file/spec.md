## ADDED Requirements

### Requirement: Case File hub with tabs
The game SHALL present a Case File hub with four tabs: Evidence, Suspects, Notes, Report. The hub header SHALL show the case title and victim.

#### Scenario: Navigating tabs
- **WHEN** the player taps a tab
- **THEN** that tab's content is shown without leaving the hub

### Requirement: Evidence cards
The Evidence tab SHALL list every item in `CASE.evidence` as a card with image, name and short description. Tapping a card SHALL open a detail view showing the full image, description and context.

#### Scenario: Viewing evidence detail
- **WHEN** the player taps an evidence card
- **THEN** a detail view shows the image, description and context, with a way to close it

#### Scenario: Image missing
- **WHEN** an evidence image file fails to load
- **THEN** the card shows a styled placeholder instead of a broken image

### Requirement: Suspect list
The Suspects tab SHALL list each suspect with portrait, name, role and a one-line bio, plus an **Interview** button. Suspects already interviewed SHALL show an "Interviewed" marker.

#### Scenario: Starting an interview
- **WHEN** the player taps Interview on a suspect
- **THEN** the interview screen opens for that suspect

### Requirement: Notes persistence
The Notes tab SHALL provide a free-text area whose content persists in `localStorage` across page reloads.

#### Scenario: Notes survive reload
- **WHEN** the player types notes and reloads the page
- **THEN** the notes are still present

### Requirement: Report entry point
The Report tab SHALL show the four report prompts (Who? Weapon? How? Why?) and a **Call the Inspector** button that opens the report screen.

#### Scenario: Opening the report
- **WHEN** the player taps Call the Inspector
- **THEN** the report screen opens
