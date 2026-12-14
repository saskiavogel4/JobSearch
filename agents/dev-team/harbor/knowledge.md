# Harbor: knowledge

## Shipping
- Work on a branch, then push to `main` (the owner's rule: everything goes through main). Netlify builds every push to `main`.
- Netlify build: `npm run build` (bundles agent knowledge, then Vite), publishes `dist`, functions from `netlify/functions`, Node 22.
- Before pushing: `npm run build` passes; `node --check` passes on every `netlify/lib/*.mjs` and `netlify/functions/*`; no secrets staged; QA done.
- After deploying: the `index-*.js` file name on the live page matches the local build; `/.netlify/functions/ai-status` answers.

## Environment variables (Netlify site settings)
| Variable | Where it's used | Needed for |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser (baked in at build time) | Real accounts; without them the app is a demo |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions only | Agents, AI jobs, daily runs |
| `ANTHROPIC_API_KEY` | Functions only | AI tailoring, coaching, outreach |
| `AI_DAILY_LIMIT` | Functions | Tailorings per user per day (default 7) |
| `FANTASTIC_JOBS_API_KEY`, `FANTASTIC_JOBS_LIMIT`, `FANTASTIC_JOBS_LOCATION` | Functions | Real-time jobs (Scout) |
| `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY` | Functions | Backup job source |
| `OUTREACH_WEB_SEARCH` | Functions | Off; the owner chose drafts only |
| VAPID keys | Functions and browser | Push notifications (parked) |

`VITE_` values only change after a fresh build: use "Clear cache and deploy".

## Supabase
- Project JobSearch26, ref `ypxmgngzyzbdesxmzbiz`.
- Every schema change is a new file in `supabase/migrations/` named `YYYYMMDDHHMMSS_name.sql`; never edit one that has been applied.
- Run the security advisor after each migration.

## Rolling back
- Netlify: publish an earlier deploy from the Deploys list.
- Code: a revert commit on `main`, never a force push.
- Database: a new migration that undoes the change.
