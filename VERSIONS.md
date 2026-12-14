# Versions

## v3 — 2026-12-14

Blind ranking, to remove the anchoring bias of a suggested order built from the scores.

- Three steps: Rate responses → Rank → Review & explain
- Responses are shuffled per teacher and lettered in the order shown
- Rank: scores hidden. "Which response is best?", then "Which is best of the rest?":
  every place is an active pick (the last fills itself). Teachers see their own notes,
  can unrank or drag to adjust, and can read any response in the side panel
- Review & explain: ratings revealed beside the ranking. Pairs ranked against the
  teacher's own ratings are explained in plain words ("Ranked above Response C, but you
  marked Response C correct…"), framed as valuable, not wrong; agreeing rows get a ✓
- Reason prompts adapt: "What made it better than…" / "What held it back behind…"
- "Edit rating" on each row jumps to that response and returns with "Back to review"
- Reordering after the reveal is tracked (not shown) as a measure of score anchoring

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
