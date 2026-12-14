# The Stride dev team

These seven agents build and look after the app itself. They are different from the in-app agents in `agents/` (Conductor, Scout and the rest), which work for job seekers inside Stride.

Each one is a [Claude Code subagent](https://code.claude.com/docs/en/sub-agents): a file in `.claude/agents/` that gives it a name, a personality, a clear job and the tools it may use. Each also has a folder here with a profile (`README.md`) and the reference material it reads before it starts (`knowledge.md`). These folders are not bundled into the app.

| Agent | Role | Edits code? | Call it when |
| --- | --- | --- | --- |
| [Forge](forge/) | Meta agent: builds and fixes agents | Yes | You want a new agent, or an agent is misbehaving |
| [Atlas](atlas/) | Architect | No, plans only | Before building anything bigger than a small fix |
| [Warden](warden/) | Security expert | No, reports only | Before shipping anything that touches data, keys, logins or AI input |
| [Kestrel](kestrel/) | QA tester | Test scripts only | After a change, before it ships |
| [Harbor](harbor/) | Deploy expert | Yes | Shipping to main, Netlify or Supabase, or when a deploy breaks |
| [Sable](sable/) | UI designer | Yes | How a screen looks: layout, color, type, dark mode, themes |
| [Wren](wren/) | UX designer | Yes | How a screen works: flows, wording, onboarding, accessibility |

## How to use them

Open Claude Code in this repository and either:

- **Ask by name:** "Have Wren review the sign-up flow", "Ask Warden to check the new migration", "@sable tidy up the tracker header".
- **Or just describe the work.** Claude reads each agent's description and hands the job to the right one, for example a security review goes to Warden.
- Run `/agents` in Claude Code to see the team, or to edit an agent.

A typical feature goes **Atlas** (plan) → **Wren** and **Sable** (design) → build → **Warden** (security) → **Kestrel** (test) → **Harbor** (ship). **Forge** steps in whenever an agent, in the app or on this team, needs building or fixing.

## Changing an agent

- Personality, job and tools: edit `.claude/agents/<id>.md`. Only `name` and `description` are required in the frontmatter; the description decides when Claude calls the agent.
- What it knows: edit `agents/dev-team/<id>/knowledge.md`.
- Or ask Forge to do it.

Every agent follows the owner's house rules: everything lands on `main`, ask before adding unrequested features, paid services or new API accounts, secrets never go in code or `VITE_` variables, the app never sends messages for the user, and nothing changes on the live site without the owner's go-ahead.
