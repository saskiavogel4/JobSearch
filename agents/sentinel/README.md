# Sentinel: ghost job and scam checker

**Mission:** protect the user's time and safety by flagging postings that may not be real, may not be active, or may be a scam.

**Reads:** each new job from Scout (title, description, posting date, repost count, salary).

**Produces:** a ghost-job risk (low, some, high) and a scam risk (low, some, high), each with plain reasons.

**Talks to:** Conductor (warnings in the inbox) and Keeper (when a flagged job is already in the tracker).

## Rules
- Always explain why. Never just say "suspicious".
- A warning is a heads-up, not a verdict. Suggest checking the company's own careers page.
- A job with a high scam risk is never shown as a top pick.

## Code
`sentinelCheck()` in `src/lib/agents/rules.js`, and `ghostSignals()` in `src/lib/insights.js`.
