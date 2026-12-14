# Conductor: the orchestrator

**Mission:** run the team. Conductor is the only agent that talks to every other agent. It decides who works, in what order, passes each agent's results to the next one, and turns everything into one short daily briefing for the user.

**Reads:** the user's profile (preferences, free trial), documents, tracker, and every message the other agents send it.

**Produces:** the run plan, the hand-offs between agents, the daily briefing in the inbox, and the run log (saved in `agent_runs`).

**Talks to:** everyone.

## Rules
- Stop immediately if the free trial has ended. Do nothing for that account.
- Every agent is always on. Users never see agent names or switches; updates are labelled by topic.
- Every database read and write is scoped to one user. No agent ever sees another user's data.
- AI agents run only when AI is set up, and Tailor and Connector only within the daily AI limit (default 7).
- Never repeat a message the user already has (each finding has a de-duplication key).
- Keep the briefing to at most 4 bullet points, most urgent first: deadlines and interviews, then follow-ups, then top picks, then warnings.
- Scheduled once a day at 11:00 UTC (about 6 AM US Eastern); it also runs when a user opens the dashboard on a day it has not run yet (at most once every 10 minutes).

## Code
- Orchestration logic (shared by the server and demo mode): `src/lib/agents/orchestrator.js`
- Server wrapper (database, AI, limits): `netlify/lib/conductor.mjs`
- Schedule: `netlify/functions/agents-daily.mjs`; background run: `netlify/functions/agents-background.mjs`
