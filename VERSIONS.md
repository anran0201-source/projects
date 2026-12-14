# Versions

## v2 — 2026-12-14

Two rounds of feedback applied to v1.

- Two-step flow: Rate responses → Rank & explain. The "Read the task" step is gone;
  the task sits above the response on the rating page
- One response at a time with a "1 of 3" counter (no tabs). Teachers must rate a
  response before moving to the next; the footer's Previous/Next move between them
- Tool calls show the original code with its output inside the same card (no copy
  button), titled "Tool call: Python" with a plain-language help tip
- Rating panel shows only the questions; only "Optional" is labelled (required stays
  the default for screen readers)
- Rank and explain on one page: each ranked row has its "why" box. Clicking a row opens
  that response in a side panel, which starts closed
- No "Required" labels on the reason boxes; Submit still checks they're filled
- Save & exit moved to the left of the bottom navigation bar

## v1 — 2026-12-14

Trajectory ranking prototype, first complete version.
Commit: `80c1aee` on `claude/blissful-johnson-luv07v`

- Four-step flow: read the task → rate each response → rank → explain & submit
- Ratings: correct (yes/no), reasoning 1–5, pedagogical clarity 1–5 (anchored labels), optional notes
- Suggested order: correct first, then reasoning + clarity; ties must be settled by the teacher
- Dragged responses and incorrect-above-correct placements are flagged
- Every response needs a ranking reason, pre-filled from rating notes
- Failed runs and model names are hidden from annotators
