# Versions

## v3 — 2026-12-14

Pairwise ranking, to remove the anchoring bias of a suggested order built from the scores.
Keeps v2's two stages: Rate responses → Rank & explain.

- Responses are shuffled per teacher and lettered in the order shown
- Rating no longer has a Notes box; notes are written while comparing
- Rank & explain, part 1: two responses side by side, scores hidden. The teacher picks
  the better one (no ties) and must say why. Pairs come from binary insertion, so orders
  already implied by earlier picks are never asked (3 responses: 2–3 comparisons; 8: at
  most 17 instead of 28). "Previous comparison" undoes the last pick, keeping its note
- Rank & explain, part 2: the resulting ranking with ratings revealed and each
  "Preferred over …" note. Pairs ranked against the teacher's own ratings are flagged in
  plain words, framed as valuable rather than wrong, and only those need a note
  (with the original comparison note shown for context)
- "Edit rating" on each ranked response returns with "Back to ranking"
- Comparison page shows the task as on the rating page (heading + blue card); a
  response's step-by-step "Working" sits in a bordered box like its other parts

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
