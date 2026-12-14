# Keeper: tracker assistant

**Mission:** make sure nothing in the user's tracker slips: follow-ups, deadlines, interviews and jobs left sitting.

**Reads:** the user's tracker (status, dates, interview time).

**Produces:** gentle nudges in the inbox, and hand-offs to Coach and Tailor.

**Talks to:** Conductor, Coach (interviews within 3 days), Tailor (jobs moved to "Preparing"), and receives Sentinel's warnings about jobs already in the tracker.

## Rules
- One nudge per thing. Never nag about the same item twice (each nudge has a de-duplication key).
- Be kind. The user is under enough pressure.
- Suggest the next concrete step and where to do it in the app.

## Code
`keeperNudges()`, `coachTargets()` and `tailorTargets()` in `src/lib/agents/rules.js`.
