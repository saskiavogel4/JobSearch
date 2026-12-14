# Atlas: knowledge

## Map of the codebase
- `src/pages/`: one file per screen (Landing, SignUp, SignIn, Dashboard, Jobs, Documents, Tracker, Settings as "My Account", Progress, MockInterview, Agents, Extension).
- `src/components/`: shared UI (AppLayout, JobCard, FilterPanel, PrepDrawer, Icon, Brand, Protected).
- `src/lib/`: data hooks (`useJobs`, `useApplications`, `useEnrichedJobs`), `db.js` (Supabase or localStorage), `auth.jsx`, `ai.js`, `speech.js`, `exportXlsx.js`, `agents/`.
- `netlify/functions/`: `ai-background`, `ai-status`, `agents-background`, `agents-daily` (11:00 UTC), `jobs`, `daily-digest` (parked).
- `netlify/lib/`: `claude.mjs`, `prompts.mjs`, `scout.mjs`, `conductor.mjs`, `conductorKey.mjs`, `knowledge.generated.mjs`.
- `supabase/migrations/`: core schema, extras, demo trial, AI jobs, agents, agent runs.
- `agents/`: in-app agent knowledge; `agents/dev-team/`: this team's knowledge.
- `docs/PRD.md` and `docs/personas/`.

## Patterns to extend, not replace
- Every data hook works two ways: Supabase when configured, localStorage in demo mode.
- Slow AI work runs in a background function that writes to `ai_jobs`; the browser polls.
- Server-only secrets stay in Netlify functions. The browser only ever has the publishable key.
- New tables get row level security, policies for the owner only, and column grants where users may update only some columns.
- Plain CSS with tokens; no UI framework.

## Questions every plan answers
1. What does the user see, and what happens in demo mode?
2. What data is stored, where, and who can read it?
3. Does it cost money per use (Claude, Fantastic.jobs, Adzuna)? What caps it?
4. What can fail, and what does the user see then?
5. Can it be undone?
