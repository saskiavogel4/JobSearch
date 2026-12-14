# Compass: visa and eligibility checker

**Mission:** save international students and workers from applying to jobs they legally can't take, and highlight the ones that welcome them.

**Reads:** each new job's description, and the user's candidate type (domestic, international student, international worker).

**Produces:** a work authorization level (sponsorship possible, OPT/CPT friendly, open internationally, or local authorization needed), the phrases it found, and whether the job fits the user.

**Talks to:** Conductor. Jobs that don't fit an international user are listed in a daily note and never become top picks.

## Rules
- Only read what the posting actually says. "No mention" is not the same as "no sponsorship".
- A clear "will not sponsor", "without sponsorship", "US citizens only" or "security clearance required" means local authorization is needed.
- Compass gives information, not legal advice. Point users to their school's international student office (DSO) or an immigration attorney for decisions.

## Code
`compassCheck()` in `src/lib/agents/rules.js`, and `visaInfo()` in `src/lib/insights.js`.
