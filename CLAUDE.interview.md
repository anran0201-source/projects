# CLAUDE.md

@AGENTS.md

## What this is
A timed 3-hour design interview. I design an AI-powered feature and build a clickable
prototype with fake data and fake AI. Afterwards I present it for 15 minutes to a PM, a head
of design and engineers. The prototype is for showing the experience, not for production.

## How to work with me
- I make the design decisions. When a choice is mine (scope, user, layout, wording), ask
  first and give 2–3 options with a recommendation. Don't guess.
- Change only what I asked for. Don't add features, screens or controls I didn't ask for.
  If you think something is missing, suggest it in one line and wait for my answer.
- When I say "restore" or "revert", put back exactly what was there before, not a new idea.
- Keep replies short: what changed, what I should look at, and any question. No long recaps.
- When I describe a layout problem, confirm which element you mean before a large change.

## Time
- Every change should take minutes, not half an hour. If something will take longer, tell me
  before you start it.
- Rough plan: 0:00–0:30 problem, user and flow (sketch first, no code);
  0:30–2:00 build the main flow; 2:00–2:30 polish and edge states; 2:30–3:00 slides and notes.
- If time runs short, a working core flow comes before polish or extra screens.

## Prototype rules
- Stack: Vite + React + TypeScript + Astryx (see AGENTS.md). Run it with `npm run dev`.
- Start from an Astryx template (`npx astryx build "<idea>"`), then replace its content.
- All fake data lives in one file (`data.ts`). Keep counts consistent everywhere they appear
  (overview totals = section counts = items listed).
- Fake data should feel real: specific issue titles, names, dates, projects. No lorem ipsum.
- Label anything the AI guesses ("AI estimate", "AI suggestion") and show why it made the
  suggestion (evidence). The user always confirms; AI never changes data on its own.
- Any made-up number (points, capacity, confidence) must have a one-line explanation I can
  repeat in the interview.
- Every bulk action has an Undo.

## Layout lessons from practice (Astryx)
- One left edge for all text on a page. Lists inside sections use `edge="outset"`.
- A muted Section inside a padded Section bleeds into its neighbours; add a gap above it.
- Collapsible sections: chevron at the start of the title; title and subtitle stay together;
  section actions sit on the title row and show only while the section is open.
- Headings follow the hierarchy: page = Heading 2, section = Heading 3, group = Heading 4.
- Toasts must not cover the content I just changed.
- Badge only for counts.

## Versions
- When I say "freeze", commit and tag it (`git tag v1`), then keep working on the next version.
  Never edit a frozen version. I may compare versions in the presentation.
- Commit after each change I accept, with a short message saying what changed for the user.

## Before you say a change is done
1. `npm run typecheck`
2. `npm run build`
3. `npx astryx doctor --built .` (no fails)
4. Open the page you changed and click through it; tell me if anything looks wrong.
Do these quickly. Don't build long test suites; this is a prototype.

## Presentation (last 30 minutes)
- Slides follow the same Astryx look as the prototype.
- Story: problem (from the brief) → my direction (user, moment) → flow → live demo →
  what I changed and why → how AI earns trust → what's next.
- Keep the brief's problem separate from my own decisions.
- Speaker notes with timings on each slide, 15 minutes in total, demo about 5 minutes.
