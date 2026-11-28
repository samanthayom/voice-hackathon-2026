# DESIGN.md — Demo Day Murder

Visual and tone guidelines. **This file is the source of truth for look & feel.** Tokens below are implemented as Tailwind v4 theme variables in `src/styles.css` (`@theme`). Use the token utilities (`bg-night`, `text-brass`, `font-display`) — never raw hex in components.

## 1. Concept

A **modern Sherlock Holmes** case, played through a **smartphone** on a rainy London night. Think BBC *Sherlock* meets a premium life-sim game: moody, cinematic, glossy, a little wry. The player is a consulting detective being texted by a Detective Inspector. Everything should feel like *evidence on a dark desk under one lamp*.

Three words: **noir · tactile · alive**.

- **Noir** — deep blacks, brass light, one red accent used sparingly for danger.
- **Tactile** — paper, brass, stamps, taped photos. Skeuomorphic touches over flat minimalism.
- **Alive** — voice is the product. Anything that speaks, listens or rings should visibly move.

Anti-goals: generic "AI gradient" purple/blue SaaS look, white backgrounds, flat grey cards, emoji as iconography, cartoon/pixel art, cluttered dashboards.

## 2. Color tokens

| Token (Tailwind) | Hex | Use |
|---|---|---|
| `ink` | `#0b0d10` | Page backdrop outside the phone |
| `night` | `#12151a` | Phone screen background |
| `charcoal` | `#1a1d22` | Cards, bubbles (received), sheets |
| `slate` | `#262b33` | Raised surfaces, borders, dividers |
| `brass` | `#c9a227` | **Primary accent**: CTAs, active tab, key labels |
| `brass-light` | `#e6c65a` | Hover/pressed highlight, glow |
| `blood` | `#8b1e1e` | Danger, "CASE COLD" stamp, record button |
| `blood-bright` | `#c0392b` | Recording pulse, errors |
| `parchment` | `#e8dcc0` | Primary text, case-file paper surfaces |
| `fog` | `#9aa3ad` | Secondary text, timestamps, captions |
| `signal` | `#3fb6a8` | "Live / connected / speaking" indicators only |

Rules:
- **Text** is `parchment` on dark; secondary is `fog`. Never pure white `#fff` or pure black text.
- **One accent per view**: brass leads; blood only for danger/verdict; signal only for live-voice state.
- Case-file *paper* (notes, evidence detail) inverts: `parchment` background, `ink` text, brass rule lines.
- Backgrounds get depth: layered radial gradient (`from-slate/40 via-night to-ink`) plus a subtle film-grain/vignette overlay (CSS only, 4–6% opacity).
- Contrast: body text ≥ 4.5:1. All tokens above pass on `night`.

## 3. Typography

| Role | Font | Tailwind | Notes |
|---|---|---|---|
| Display / titles | Playfair Display 600–800 | `font-display` | Case title, screen headings, verdict stamp, inspector name |
| UI / body | Inter 400–600 | `font-sans` | Messages, buttons, descriptions |
| Case labels / data | JetBrains Mono 400–500 | `font-mono` | `EXHIBIT A`, timestamps, call timer, score |

Scale (px): 12 label · 14 caption · 16 body · 20 card title · 28 screen title · 40 hero.
- Labels: `font-mono text-xs uppercase tracking-[0.18em] text-brass`.
- Titles: `font-display font-bold leading-tight`. Tight tracking on hero only.
- Line length: ≤ 38ch inside the phone. Captions ≤ 2 lines.

## 4. Layout, shape, depth

- **Phone frame**: 390×844, `rounded-[48px]`, 10px black bezel, notch, status bar (time + signal). On viewports ≤ 480px the frame disappears and the app is full-bleed (`100dvh`). Respect safe-area insets.
- **Radius**: cards `rounded-2xl` (16), bubbles `rounded-3xl` (24) with a tighter corner on the tail side, buttons `rounded-full`, evidence photos `rounded-lg` with a slight rotation (`-rotate-1` / `rotate-1`) like taped prints.
- **Spacing**: 4px base. Screen padding `px-5`; vertical rhythm `gap-4`; cards `p-4`.
- **Depth**: soft heavy shadows (`shadow-[0_20px_60px_rgba(0,0,0,.6)]`), 1px inner borders in `slate`, brass glow (`shadow-[0_0_24px_rgba(201,162,39,.35)]`) on the single primary action.
- **Tap targets** ≥ 48px. Primary button ≥ 56px tall. Bottom-anchored primary actions (thumb reach).

## 5. Components

**Primary button (`brass`)** — pill, `bg-brass text-ink font-semibold`, glow, `active:scale-[.97]`. One per screen. Secondary: `border border-slate text-parchment`. Destructive/hang-up: `bg-blood`.

**Message bubbles** — Inspector (received): `bg-charcoal`, left, tail bottom-left, small `font-mono` sender label. Player (sent): `bg-brass text-ink`, right. Typing indicator = 3 brass dots bouncing. Messages slide up 8px + fade in, 350ms, staggered 700ms.

**Lock screen** — huge `font-display` time, date in `fog`, one notification card (glass: `bg-white/5 backdrop-blur-xl border border-white/10`) with inspector avatar and "New message".

**Incoming call** — full-bleed portrait of the inspector, dark gradient up from the bottom, name in `font-display`, "Detective Inspector" label, pulsing brass ring behind the green/brass answer button (`animate-ring`). In-call: timer in `font-mono`, live caption block at the bottom (`text-lg`, parchment, current line bright, previous dim), blood hang-up button.

**Tab bar (Case File)** — bottom bar: Evidence · Suspects · Notes · Report. Active = brass icon + label + 2px brass top line. Inline SVG line icons, 1.5px stroke (no emoji).

**Evidence card** — photo like a taped print (white-ish `parchment` border 6px, slight rotation, drop shadow), `EXHIBIT A` mono label in brass, name in `font-display`, 2-line description. Tap → bottom sheet on parchment paper with full image, description, context.

**Suspect card** — large portrait (4:5), name `font-display`, role `font-mono` brass, one-line bio, "Interview" button. "INTERVIEWED" = small blood rubber-stamp rotated −6°.

**Interview screen** — portrait fills the upper 55% with vignette; speaking state = `signal` ring pulsing around the portrait + animated waveform bars. Transcript bubbles below (compact). **Hold-to-talk**: 96px brass circle, mic icon; while held → scales 1.1, turns `blood-bright` with expanding rings and "Listening…". Evidence tray = horizontal scroll of small evidence thumbnails above the button. Text-fallback = collapsed "Type instead" row.

**Report screen** — styled as a call with the inspector; four prompts (WHO · WEAPON · HOW · WHY) as parchment index cards checking off visually as the transcript is never shown pre-submission (just a calm waveform). Record toggle = same big circle; timer in mono.

**Verdict** — full-screen stamp: `CASE SOLVED` (brass) or `CASE COLD` (blood), `font-display` 800, rotated −8°, double border, scales in from 2.2× to 1× with a thud (`animate-stamp`). Score as `3/4` in mono; four rows (who/weapon/how/why) with ✓/✗ icons (SVG) and one-line notes on parchment paper; inspector debrief plays aloud with live caption.

## 6. Motion

CSS only (Tailwind keyframes in `@theme`). Durations: micro 150ms, UI 250–350ms, hero 500–700ms. Easing: `cubic-bezier(.2,.8,.2,1)` out; stamp uses a springy `cubic-bezier(.2,1.4,.4,1)`.

Required motion: typing dots · message slide-in · incoming-call ring pulse · speaking ring/waveform · PTT listening rings · evidence card lift on press · stamp slam · screen transitions (fade+8px rise). Honour `prefers-reduced-motion` (kill rings/bounces, keep fades).

## 7. Imagery & art direction (AI-generated)

**Look**: stylized **3D life-simulation video-game render** (Sims-grade): clean sculpted characters, slightly exaggerated proportions, glossy skin, soft subsurface lighting, rich materials — *not* photoreal, *not* cartoon. Cinematic **modern-London noir** lighting: single warm brass key light, cool blue rain-lit rim, deep shadows.

Shared style suffix (append to **every** image prompt for consistency):

> `stylized 3D life-simulation video game character render, soft cinematic lighting, warm brass key light with cool blue rim light, modern London noir, rainy night, shallow depth of field, rich detail, dark moody background, no text, no watermark`

Per-asset templates:
- **Portraits** (suspects, inspector) — `waist-up portrait of {description}, {expression}, facing camera, 4:5 framing, ` + suffix. Same camera/lens/lighting across all so they look like one cast.
- **Evidence** — `{object} on a dark wooden evidence table, single overhead spotlight, evidence marker tent card, top-down 3/4 view, ` + suffix. Square.
- **Background** — `moody empty startup demo-day hall backstage at night, rain on windows, neon glow, ` + suffix. Portrait 1024×1536, heavily darkened by an overlay.

Files: `public/img/{inspector,<suspect-id>,<evidence-id>,bg}.png`. Every `<img>` has a gradient + silhouette fallback so a missing image never shows a broken icon. Overlay a bottom gradient on portraits so text is always legible.

## 8. Voice & copy

- **Inspector** (DI Hargreave): gruff, dry, economical British English. Short sentences. Never explains the rules; he hands you a case.
- **UI microcopy**: terse, in-world. "Call the Inspector", "Present evidence", "Hold to speak", "Case file", "Exhibit A". No exclamation marks, no "Oops!" — errors sound like the inspector: *"Line's bad, detective. Try that again."*
- **Suspects**: in character always, 1–3 sentences, never break the fourth wall.
- Labels in UPPERCASE mono; everything else sentence case.

## 9. Sound

Inspector and suspects are Inworld voices (the product). Add only: ring tone on incoming call (short loop, optional), a soft paper/stamp thud on verdict. Everything else silent. All audio starts after the user's first tap (autoplay policy). Provide a mute toggle if time allows.

## 10. Accessibility & resilience

- Every spoken line is also shown as text (captions). Voice features have a typed fallback.
- Visible focus rings (`focus-visible:ring-2 ring-brass`). Buttons are real `<button>`s with labels; icons get `aria-label`.
- Don't rely on color alone for ✓/✗ or state — pair with icon/text.
- Works with images missing, mic denied, or API down (show in-voice error + retry).

## 11. Do / Don't

| Do | Don't |
|---|---|
| One brass CTA per screen | Multiple competing bright buttons |
| Layer gradients, grain, vignette | Flat solid grey backgrounds |
| Mono uppercase labels for "case-file" feel | Emoji icons |
| Show voice state (listening / speaking / thinking) at all times | Leave the player guessing if the mic is live |
| Reuse the shared image style suffix | Mix art styles between assets |
| Keep screens to one idea | Cram tabs + transcript + tray into one view |
