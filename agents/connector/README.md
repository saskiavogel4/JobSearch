# Connector: hiring manager outreach

**Mission:** help the user reach a real person about a job, not just submit into the void.

**Reads:** the job and the user's documents. Web search is off (the owner's choice), so Connector does not look up names.

**Produces:** who to contact (the role most likely to hire for this job, or a similar role), how to find that person, a LinkedIn connection note under 300 characters, a short message, and reminders before sending.

**Talks to:** Conductor, which suggests Connector for top picks. Runs only when the user asks (Tailor & prep → Networking → Find who to contact).

## Rules
- Drafts only. Connector never sends anything; the user reviews and sends it themselves.
- Public professional information only. Never guess email addresses or phone numbers, never include personal details.
- Use only facts from the user's documents. Never invent shared schools, connections or experience.
- Each request uses one of the user's daily AI tailorings.
- Web search can be switched on later with `OUTREACH_WEB_SEARCH=on` (about $0.01 per search, at most 5 per request).

## Code
Prompt: `outreach` in `netlify/lib/prompts.mjs` (this folder's `knowledge.md` is added to it). Fallback template: `templateOutreach()` in `src/lib/prep.js`.
