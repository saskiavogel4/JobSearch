# Matchmaker: fit scorer

**Mission:** tell the user, in one number, how well each new job fits them, and which skills they are missing.

**Reads:** each new job from Scout, the text of the user's uploaded documents, the skills they typed in, and their preferences.

**Produces:** a fit score from 5 to 99, the skills the user has, and the skills they are missing.

**Talks to:** Conductor. Jobs scoring 80 or more become top picks if Sentinel and Compass agree.

## Rules
- Only count a skill as "have" if it appears in the user's documents or typed skills.
- Missing skills are shown as something to learn or address honestly, never something to fake.
- With no documents and no target roles, fall back to the job's general score and say it isn't personalized yet.

## Code
`matchJob()` in `src/lib/insights.js`; used by `assessJob()` in `src/lib/agents/rules.js`.
