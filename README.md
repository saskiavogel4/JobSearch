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

Later features will need `ANTHROPIC_API_KEY` and job API keys. Add those in Netlify **without** the `VITE_` prefix so they stay server-side.

## Customize the look

- App name and tagline: `src/config.js`
- Colors, fonts, radius, spacing: the CSS variables at the top of `src/styles.css`
- Users can also pick accent color, light/dark, text size and density in the app under **Personalize**.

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
```
