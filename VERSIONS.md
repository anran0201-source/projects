# Versions

## v3 — 2026-12-14

Feedback round 2 applied to v2.

- Tool call output now sits inside the code card; no copy button
- Rating panel: removed the "Rate Response A" heading and subtitle; only "Optional" is
  labelled (required stays the default for screen readers)
- Rank & explain: removed the "Required" labels on the reason boxes
- ‹ 1 of 3 › arrows next to the response heading, so teachers can move between responses
  at any time, including after going back from ranking

## v2 — 2026-12-14

Feedback round 1 applied to v1.

- "Read the task" step removed: teachers know what a good answer looks like.
  The task now sits above the response on the rating page
- Rating page shows one response at a time with "1 of 3", no tabs and no repeated
  task line. Teachers must rate a response before moving to the next; Previous is always allowed
- Tool calls show the original code and output under "Tool call: Python", with a
  help tip that explains it in plain language
- Rank and Explain & submit are now one page: each ranked row has its "why" box,
  and clicking a row shows that response in a side panel (opens on #1)
- Flow is now two steps: Rate responses → Rank & explain

## v1 — 2026-12-14

Trajectory ranking prototype, first complete version.
Commit: `80c1aee` on `claude/blissful-johnson-luv07v`

- Four-step flow: read the task → rate each response → rank → explain & submit
- Ratings: correct (yes/no), reasoning 1–5, pedagogical clarity 1–5 (anchored labels), optional notes
- Suggested order: correct first, then reasoning + clarity; ties must be settled by the teacher
- Dragged responses and incorrect-above-correct placements are flagged
- Every response needs a ranking reason, pre-filled from rating notes
- Failed runs and model names are hidden from annotators
