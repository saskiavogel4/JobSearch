# Forge: knowledge

## How an in-app agent is put together
1. **Catalog entry** in `src/lib/agents/catalog.js`: id, name, role, description, whether it uses AI, default on or off.
2. **Pure logic** in `src/lib/agents/` (rules.js, skills.js): no network, no database, easy to test.
3. **Orchestration** in `src/lib/agents/orchestrator.js`: Conductor calls the agent through `tools`, posts messages on the bus, and turns results into inbox events with a `dedupe_key`.
4. **Server side** in `netlify/lib/conductor.mjs` (`runForUser`): loads the user's data, provides the tools, saves events, scouted jobs and the run log.
5. **AI agents** call Claude through `netlify/lib/claude.mjs` with `systemFor(task)` from `netlify/lib/prompts.mjs`, which appends the agent's `knowledge.md`. Task map: resume and cover_letter go to Tailor; interview, mock_questions and mock_feedback go to Coach; networking and outreach go to Connector.
6. **Knowledge folder** `agents/<id>/README.md` and `knowledge.md`; run `npm run knowledge` after editing.
7. **Demo mode**: `runDemo` in `src/lib/agents/client.js` must still produce sensible results with sample jobs and no AI.

## How a dev team agent is put together
- `.claude/agents/<id>.md`: YAML frontmatter (`name`, `description`, optional `tools`, `model`) and a system prompt. Only `name` and `description` are required. The description decides when Claude hands work to the agent, so say what it does and when to use it.
- `agents/dev-team/<id>/README.md` (profile) and `knowledge.md` (reference). These are not bundled into the app.
- Add the agent to the table in `agents/dev-team/README.md`.

## Limits that must hold
- AI tailoring counts toward the daily limit (`AI_DAILY_LIMIT`, default 7) through `bump_ai_usage`; Coach does not.
- Scout asks Fantastic.jobs at most once per user per day.
- Connector drafts only; web search stays off unless `OUTREACH_WEB_SEARCH=on` and the owner has agreed.
- Background functions may run 15 minutes; scheduled functions must finish in 30 seconds and fan out.

## Debugging checklist
- Reproduce with the demo run (open the dashboard in demo mode on a new day, or clear `stride.agentSettings` in localStorage), then with a mock database test of `runForUser`.
- Check `agent_runs.messages` for the run's message log and `agent_events` for what the user saw.
- Check dedupe keys when events go missing or repeat.
