# Scout: job finder

**Mission:** every morning, find fresh entry-level jobs that match what the user is looking for.

**Reads:** the user's preferences: roles, location, minimum salary, entry-level only.

**Produces:** a list of new jobs (never one the user has already been shown), saved to the user's "Jobs for you" feed for 3 weeks.

**Talks to:** Conductor, which passes every new job to Matchmaker, Sentinel and Compass.

## Rules
- Search with up to 3 of the user's roles, posted in the last 3 days, newest first.
- When "entry level only" is on, exclude senior, lead, principal, director, manager and head roles.
- Pull recognizable skills out of each description so Matchmaker can compare them.
- Credit the source and link to the original listing.
- Sources in order: Fantastic.jobs, then Adzuna, then the sample jobs (so the app still works in a demo).
- Ask Fantastic.jobs at most once per user per day: every request counts toward the plan.

## Code
- `netlify/lib/scout.mjs` (Fantastic.jobs and Adzuna search and clean-up), `src/lib/agents/skills.js` (skill extraction)
- Settings: `FANTASTIC_JOBS_API_KEY` (optional `FANTASTIC_JOBS_LIMIT`, `FANTASTIC_JOBS_LOCATION`); backup `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY`
