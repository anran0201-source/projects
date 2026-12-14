# Versions

## v1 — 2026-12-14

Trajectory ranking prototype, first complete version.
Commit: `80c1aee` on `claude/blissful-johnson-luv07v`

- Four-step flow: read the task → rate each response → rank → explain & submit
- Ratings: correct (yes/no), reasoning 1–5, pedagogical clarity 1–5 (anchored labels), optional notes
- Suggested order: correct first, then reasoning + clarity; ties must be settled by the teacher
- Dragged responses and incorrect-above-correct placements are flagged
- Every response needs a ranking reason, pre-filled from rating notes
- Failed runs and model names are hidden from annotators
