# Stride agents: knowledge folders

These are the agents that work for job seekers inside the app. The team that builds the app (Forge, Atlas, Warden, Kestrel, Harbor, Sable and Wren) is in [`dev-team/`](dev-team/).

Each agent has its own folder:

- `README.md`: the agent's profile. Mission, what it reads, what it produces, who it talks to, its rules, and where its code lives.
- `knowledge.md`: the reference material the agent works from. For the agents that use AI (Coach, Tailor, Connector), this file is added to the AI's instructions on every request, so editing it changes how they write.

After editing a `knowledge.md`, run `npm run knowledge` (it also runs automatically on every `npm run build`), which regenerates `netlify/lib/knowledge.generated.mjs`.

## The team

| Agent | Role | Uses AI | Talks to |
| --- | --- | --- | --- |
| [Conductor](conductor/) | Orchestrator: plans each run, passes work between agents, writes the daily briefing, enforces limits | No | Everyone |
| [Scout](scout/) | Job finder | No | Conductor → Matchmaker, Sentinel, Compass |
| [Matchmaker](matchmaker/) | Fit scorer | No | Conductor, Connector (top picks) |
| [Sentinel](sentinel/) | Ghost job and scam checker | No | Conductor, Keeper (flagged jobs in your tracker) |
| [Compass](compass/) | Visa and eligibility checker | No | Conductor |
| [Keeper](keeper/) | Tracker assistant | No | Conductor, Coach (upcoming interviews), Tailor (jobs being prepared) |
| [Coach](coach/) | Interview coach | Yes | Conductor |
| [Tailor](tailor/) | Résumé and cover letter writer (uses daily tailorings) | Yes | Conductor |
| [Connector](connector/) | Hiring manager outreach (on request) | Yes | Conductor |

## How a run works

1. **Conductor** checks the free trial, then makes a plan. Every agent is always on; users never see or switch them.
2. It asks **Scout** for new jobs, and hands every new job to **Matchmaker**, **Sentinel** and **Compass**.
3. It asks **Keeper** to review the tracker. Keeper hands upcoming interviews to **Coach** and jobs moved to "Preparing" to **Tailor**. Sentinel's warnings about jobs already in the tracker go to Keeper too.
4. High-fit, safe, eligible jobs go back to the user as top picks, with a suggestion to use **Connector**.
5. Conductor writes the daily briefing, posts everything to "Your updates" on the user's dashboard (labelled by topic, not agent name), and saves the run's message log in `agent_runs` for debugging.

Ground rules for every agent: only the user's own data, never invent facts about the user, never send anything on the user's behalf, respect the trial and the daily AI limit.
