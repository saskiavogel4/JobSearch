# Scout: job finder

**Mission:** every morning, find fresh entry-level jobs that match what the user is looking for.

**Reads:** the user's preferences: roles, location, minimum salary, entry-level only.

**Produces:** a list of new jobs (never one the user has already been shown), saved to the user's "Jobs for you" feed for 3 weeks.

**Talks to:** Conductor, which passes every new job to Matchmaker, Sentinel and Compass.

## Rules
- Search with up to 3 of the user's roles, posted in the last 3 days, newest first.
- When "entry level only" is on, exclude senior, lead, principal, director, manager and head roles.
- Pull recognizable skills out of each description so Matchmaker can compare them.
- Credit the source (Adzuna) and link to the original listing.
- If no job source is set up, use the sample jobs so the app still works in a demo.

## Code
- `netlify/lib/scout.mjs` (Adzuna search and clean-up), `src/lib/agents/skills.js` (skill extraction)
- Settings: `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, optional `ADZUNA_COUNTRY` (default `us`)
