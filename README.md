# Stride (JobSearch)

A calmer way for recent graduates to find and apply for jobs. Personalized job feed, honest AI-assisted résumé and cover letter tailoring, and an application tracker.

- Product requirements: [`docs/PRD.md`](docs/PRD.md)
- Persona diaries: [`docs/personas/`](docs/personas/)

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

Without Supabase keys the app runs in **demo mode**: you can click through everything, and data stays in your browser.

## Deploy on Netlify

1. In Netlify, **Add new site → Import an existing project →** GitHub → `saskiavogel4/JobSearch`, branch `main`.
   Build settings come from `netlify.toml` (`npm run build`, publish `dist`).
2. **Site configuration → Environment variables**, add:

   | Key | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable key |

3. Redeploy (env vars are read at build time).
4. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your Netlify URL and add `https://YOUR-SITE.netlify.app/**` to **Redirect URLs**, so confirmation and password-reset emails link back to the app.

### All environment variables

| Key | Needed for | Secret? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Accounts, data | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Accounts, data | No (protected by Row Level Security) |
| `SUPABASE_SERVICE_ROLE_KEY` | AI tailoring, background agents (and notifications later) | **Yes** |
| `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push notifications (parked for now, see `FEATURES` in `src/config.js`) | private key **yes** |
| `ANTHROPIC_API_KEY` | AI résumé & cover letter tailoring, interview prep, networking drafts | **Yes** |
| `AI_DAILY_LIMIT` | Optional, AI tailorings per user per day (default 7) | No |
| `FANTASTIC_JOBS_API_KEY` | Real-time job listings for the Scout agent, from company career sites (fantastic.jobs). Scout asks at most once per user per day | **Yes** |
| `FANTASTIC_JOBS_LIMIT`, `FANTASTIC_JOBS_LOCATION` | Optional: jobs per request (default 20) and the location when a user hasn't set one (default `United States`) | No |
| `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` | Optional backup job source for Scout (free account at developer.adzuna.com). With neither job source, Scout uses sample jobs | key **yes** |
| `ADZUNA_COUNTRY` | Optional, Adzuna country code for Scout (default `us`; e.g. `gb`, `ca`, `de`) | No |
| `OUTREACH_WEB_SEARCH` | Optional, set to `on` to let the hiring manager agent search the web (about $0.01 per search, max 5 per request). Off by default | No |

Secret keys must **never** start with `VITE_` (anything with that prefix is bundled into the browser).
Generate VAPID keys with `npx web-push generate-vapid-keys`.

## Demo plan

- **7-day free trial** from sign-up. The end date is stored in `profiles.trial_ends_at` and users cannot change it. After it ends, the app shows a "trial ended" screen and AI requests are refused server-side.
- **Up to 7 AI tailorings per day** per user (server-enforced, shown in My Account and the Tailor panel).
- Change the numbers in `src/config.js` (display) and `AI_DAILY_LIMIT` in Netlify (enforcement). Trial length for new users is the column default in the database.

## Features

- Email/password accounts (Supabase Auth), password reset
- **My documents**: private uploads (PDF, Word, text, images) with per-user storage rules and 60-second links; text is extracted in the browser for matching
- **Jobs for you**: filters (location, national/international, work authorization incl. OPT/CPT and visa sponsorship, workplace, contract, industry, salary, date posted), sorting, saved default filters
- **Match score & missing skills** from your documents and skills; **visa flag**; **ghost job detector**; **salary insight**
- **Tracker** spreadsheet: status, link, dates, follow-up (auto-set a week after applying), interview time, tailored résumé & cover letter, contact, notes, grouped by stage; Excel (.xlsx) download
- **Tailor & prep** panel per job: AI résumé and cover letter tailoring (save to My documents, linked in the tracker), interview prep and networking messages (templates until `ANTHROPIC_API_KEY` is set), calendar links (Google) and `.ics` export
- **Mock interview** (voice only): a friendly interviewer asks questions tailored to the job and industry out loud, you answer out loud, and you get feedback at the end (score, strengths, what to work on, per-answer tips, pace and filler words). Uses the browser's free built-in speech (Chrome, Edge or Safari; no key needed). Questions and coaching come from Claude when `ANTHROPIC_API_KEY` is set (one full interview counts as one of the 7 daily tailorings); otherwise built-in questions and automatic tips
- **Agents** (background helpers, always on and invisible to users: no page and no switches; their findings appear in "Your updates" on the dashboard, in Jobs for you and in the tracker): Scout (finds new jobs daily), Matchmaker (fit score and missing skills), Sentinel (ghost jobs and scams), Compass (visa and work authorization), Keeper (follow-ups, deadlines, interviews), Coach (prep notes before interviews), Tailor (opt-in drafts for jobs moved to "Preparing"), Connector (on request: who to contact about a job and drafts you send yourself; never sends anything), and Conductor, the orchestrator (plans each run, passes work between agents, writes the daily briefing, enforces the trial and daily limits; runs daily at 11:00 UTC via `agents-daily`). They also run once when a user opens the app on a day the daily run hasn't happened yet. Tailor drafts only for jobs moved to "Preparing" and uses the daily tailorings. Each agent has a knowledge folder in [`agents/`](agents/) (profile plus reference material); the AI agents read theirs on every request (`npm run knowledge` after edits). Logic: `src/lib/agents/` (orchestrator, rules); server: `netlify/lib/` and `netlify/functions/agents-*.mjs`
- **Progress** dashboard: applications per week, response rate, status breakdown
- **Daily push notifications** (built, switched off for now: `FEATURES.notifications` in `src/config.js`)
- **Browser extension** (`extension/`, also downloadable in the app) to save jobs from any site
- **My Account**: plan and usage, job preferences, and look: accent (8 + custom), light/dark/auto, font, text size, corners, density, high contrast, reduce motion, start page, home sections; saved to your account

## Dev team (Claude Code subagents)

Seven agents in `.claude/agents/` help build the app: **Forge** (meta agent, builds and fixes agents), **Atlas** (architect), **Warden** (security), **Kestrel** (QA tester), **Harbor** (deploy), **Sable** (UI designer) and **Wren** (UX designer). In Claude Code, ask for one by name ("have Warden review this") or just describe the work. Profiles, knowledge and how-to: [`agents/dev-team/`](agents/dev-team/).

## Database

Migrations live in `supabase/migrations/` and are already applied to the JobSearch26 project.

## Customize the look

- App name and tagline: `src/config.js`
- Colors, fonts, radius, spacing: the CSS variables at the top of `src/styles.css`
- Users can also pick accent color, light/dark, text size and density in the app under **My Account**.

## Project structure

```
src/
  config.js            app name + tagline
  styles.css           design tokens and all styles
  lib/                 supabase client, auth, theme, job hooks, sample jobs
  components/          layout, job card, icons
  pages/               landing, sign up/in, dashboard, jobs, documents, tracker, settings
netlify/functions/     server code (jobs feed placeholder)
docs/                  PRD and persona diaries
agents/                in-app agent knowledge; agents/dev-team/ for the dev team
.claude/agents/        dev team subagents (Claude Code)
```
