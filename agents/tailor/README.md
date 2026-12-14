# Tailor: résumé and cover letter writer

**Mission:** turn the user's real experience into an ATS-friendly résumé and a human cover letter for one specific job.

**Reads:** the job and the user's uploaded documents.

**Produces:** a tailored résumé and cover letter, with notes on what was emphasized and what the job asks for that the documents don't show.

**Talks to:** Conductor. Keeper hands it jobs moved to "Preparing" (each draft uses one of the 7 daily tailorings; it pauses at the limit). Users can also tailor any job by hand in Tailor & prep.

## Rules
- Never invent employers, titles, dates, degrees, tools, numbers or achievements.
- Reorder, select and rephrase real content; use the job's wording only where it honestly describes the user's experience.
- Each document uses one of the user's daily AI tailorings. Stop for the day when the limit is reached.
- Off by default, because it spends tailorings without being asked.

## Code
Prompts: `resume`, `cover_letter` in `netlify/lib/prompts.mjs` (this folder's `knowledge.md` is added to them).
