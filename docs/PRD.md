# Stride — Product Requirements Document

**Status:** Draft v0.1 · December 14, 2026
**Owner:** S (saskiavogel4)
**Working name:** Stride (placeholder, change in `src/config.js`)
**Repo:** `saskiavogel4/JobSearch` · deployed from `main` to Netlify

---

## 1. Summary

Stride is a web app that helps recent graduates find and apply for jobs in a hard market. Each person creates an account, tells Stride what they want, uploads their résumé and supporting documents, and gets a short, personalized list of real entry-level jobs. AI agents then help tailor a résumé and cover letter to each job, using only the person's own experience, and every application is tracked in one place.

The goal is to give job seekers back their time and their confidence.

## 2. Problem

Recent graduates describe the same loop: hours of scrolling across LinkedIn, Indeed, Handshake and company sites; "entry-level" posts that ask for 3+ years; hours of rewriting a résumé for one application; silence or ghosting; and no record of what they sent where. Generic AI tools help a little but sound robotic and sometimes invent experience, which is risky.

The result is burnout, wasted time, and the feeling that it's their own fault.

## 3. Research: personas

Two diary studies were written to build empathy for the people Stride serves. They are fictional composites based on common graduate experiences.

- [Diary 1 — Maya Okafor](personas/diary-maya.md): marketing grad living at home in Ohio, 112 applications in, lost to scrolling and ATS rules.
- [Diary 2 — Daniel Reyes](personas/diary-daniel.md): first-gen M.S. Information Systems grad in Tampa working retail shifts, with about six free hours a week.

### Key insights

| # | Insight | Evidence | Implication |
| --- | --- | --- | --- |
| 1 | **Finding** jobs costs as much time as **applying** | Maya spends ~2 hrs/day just searching | Personalized, de-duplicated daily feed |
| 2 | "Entry level" labels can't be trusted | Both see 3+ years required | Filter out posts that ask for too much experience |
| 3 | Tailoring works but doesn't scale | Maya's rewrite got a screen; took 4 hrs | AI-assisted tailoring with human review |
| 4 | Generic AI invents facts and sounds fake | Daniel nearly sent an invented project | Grounded generation: only use uploaded documents; "your voice" setting |
| 5 | Formatting silently kills applications | Maya's two-column Canva résumé | ATS-safe output by default, with a short explanation |
| 6 | No memory of what was sent | Maya digs through Sent mail before interviews | Store exact versions per application |
| 7 | Follow-ups fall through the cracks | Daniel's "waiting??" notes | Tracker with follow-up reminders |
| 8 | Time and money are scarce | Daniel works shifts, has loans | Mobile-first, fast flows, generous free tier |
| 9 | Emotional toll is real | "Not your fault" was the turning point | Warm, honest tone; visible progress; no shame language |

## 4. Goals and non-goals

### Goals
1. Cut time spent **finding** good-fit jobs by at least half.
2. Cut time to produce a tailored application from hours to under 15 minutes, including review.
3. Give users a single, trustworthy record of every application.
4. Make users feel supported, not judged.

### Non-goals (for now)
- Auto-applying to jobs without the user's review.
- Being a job board that hosts its own employer listings.
- Recruiter or employer-side features.
- Native mobile apps (the web app must work well on phones instead).

## 5. Target users

- **Primary:** Graduates 0–2 years out of a bachelor's or master's program, searching for their first or second professional role, in the US to start.
- **Secondary:** Career switchers and bootcamp grads with similar "entry-level" struggles.

## 6. User stories

**Account and setup**
- As a job seeker, I can create an account with my email and a password, and sign in on any device.
- I can reset my password by email if I forget it.
- I can tell Stride my target roles, location, workplace type (remote / hybrid / on-site), minimum salary, and whether to hide fake "entry-level" posts.
- I can personalize the look: accent color, light/dark, text size, density.

**Documents**
- I can upload my résumé, CV, portfolio pieces, certificates and transcripts (PDF or Word).
- I can see and delete my documents at any time; they are private to me.

**Finding jobs**
- I see a daily feed of jobs ranked by fit with my preferences, with duplicates removed.
- I can search and filter, and save jobs for later.
- I see why a job is a good fit (matched skills, salary, location).

**Tailoring (AI agents)**
- For any saved job, I can generate a tailored résumé and cover letter draft.
- Drafts use only facts from my uploaded documents; anything uncertain is flagged for me to confirm.
- I can choose a tone ("professional", "warm", "concise") so it sounds like me.
- I can edit the draft and export it as an ATS-friendly PDF or Word file.

**Tracking**
- When I apply, Stride saves the exact résumé and cover letter I used.
- I can move applications through Saved → Applied → Interviewing → Offer / Closed.
- Stride reminds me to follow up after a set number of days.
- I see simple weekly progress ("6 good-fit applications this week").

## 7. Feature scope and phases

| Phase | Scope | Status |
| --- | --- | --- |
| **0. Foundation** | Vite + React app, Netlify config, landing page, email/password sign-up and sign-in (Supabase Auth), password reset, personalization (theme), job preferences, dashboard, sample job feed, documents and tracker layouts, demo mode when keys are missing | ✅ Done (this release) |
| **1. Profiles & documents** | `profiles` table with Row Level Security; move preferences there; Supabase Storage bucket for uploads (PDF/DOCX, 10 MB) with per-user access; parse résumé text | Next |
| **2. Real job search** | Netlify Function calls 1–2 job APIs (candidates: Adzuna, USAJOBS, JSearch, Remotive; check current terms and pricing first); normalize, de-duplicate, score fit against preferences; cache results per user per day | Planned |
| **3. Tracker** | `applications` table; drag between columns; follow-up reminders (email or in-app) | Planned |
| **4. AI tailoring agents** | Netlify Function calls the Claude API with the user's documents and the job description; grounded résumé and cover letter drafts; fact-check pass that flags anything not in the source documents; export to PDF/DOCX; per-user usage limits | Planned |
| **5. Polish & launch** | Onboarding flow, accessibility audit, analytics (privacy-friendly), custom domain, terms and privacy pages | Planned |

## 8. Experience and design principles

1. **Calm, not busy.** Soft neutral backgrounds, one accent color, generous spacing, few choices per screen.
2. **Easy to understand.** Plain language, no jargon. Every page says what it is for in one line.
3. **Easy to personalize.** All colors, sizes and spacing come from CSS variables in `src/styles.css`; users can switch accent, light/dark, text size and density in *Personalize*.
4. **Honest and kind.** Never shame ("You've only applied to 2 jobs!"). Celebrate effort. Never invent experience.
5. **Mobile-first.** Every flow must work one-handed on a phone during a work break.
6. **Accessible.** WCAG 2.2 AA contrast, keyboard navigation, visible focus, respects device dark mode.

## 9. Technical approach

| Layer | Choice | Notes |
| --- | --- | --- |
| Front end | React 19 + Vite + React Router | Static build served by Netlify |
| Hosting | Netlify | Builds from `main`; `netlify.toml` sets build, SPA redirect, security headers |
| Server code | Netlify Functions (`netlify/functions`) | Keeps API keys server-side; `jobs.js` is a placeholder today |
| Auth | Supabase Auth (email + password) | Email confirmation recommended; publishable key in browser is safe with RLS |
| Database | Supabase Postgres | Row Level Security on every table: users only see their own rows |
| File storage | Supabase Storage | Private bucket, per-user folder |
| AI | Claude API (Anthropic) | Called only from Netlify Functions |
| Job data | Job APIs (TBD) | Called only from Netlify Functions, cached |

### Environment variables

| Name | Where | Needed for |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Netlify (build) | Sign-up / sign-in |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Netlify (build) | Sign-up / sign-in |
| `ANTHROPIC_API_KEY` | Netlify (functions only) | Phase 4 |
| Job API keys (e.g. `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`) | Netlify (functions only) | Phase 2 |

Server-only keys must **never** start with `VITE_`, because anything with that prefix is bundled into the browser.

### Planned data model (Phase 1–3)

- `profiles` (id = auth user id, full_name, roles, location, workplace[], min_salary, entry_level_only, theme jsonb)
- `documents` (id, user_id, kind, file_path, file_name, parsed_text, created_at)
- `saved_jobs` (id, user_id, source, external_id, payload jsonb, saved_at)
- `applications` (id, user_id, job_id, status, resume_version_id, cover_letter_version_id, applied_at, follow_up_at)
- `generated_documents` (id, user_id, job_id, kind, content, created_at)

## 10. Privacy, safety and trust

- Résumés contain personal data. Store them in a private bucket, protect every table with RLS, and let users delete everything.
- Never send documents to third parties except the AI provider at the moment of tailoring, and say so clearly.
- AI output must be grounded in the user's own documents. A second check flags any claim not found in the source.
- The user always reviews before anything is exported or sent.
- Respect job API terms (attribution, caching limits, no scraping where forbidden).

## 11. Success metrics

| Metric | Target (first 3 months after Phase 4) |
| --- | --- |
| Activation: sign-up → preferences set → first job saved | ≥ 60% |
| Median time to a tailored application (incl. review) | ≤ 15 min |
| Weekly active users returning 3+ weeks | ≥ 35% |
| Users who report "I feel more in control of my search" | ≥ 70% in survey |
| Tailored drafts with a flagged invented fact that the user didn't catch | 0 known cases |

## 12. Risks and open questions

| Risk / question | Mitigation or decision needed |
| --- | --- |
| Job API coverage, cost and terms vary | Compare Adzuna, USAJOBS, JSearch, Remotive before Phase 2 |
| AI cost per user | Per-user daily limits; cache; smaller model for scoring |
| AI hallucination | Grounding + fact-check pass + mandatory review |
| Which regions to cover first? | **Open:** US only, or also other countries? |
| Free vs paid? | **Open:** free for everyone with limits, or a paid tier later? |
| Final app name and domain | **Open:** "Stride" is a placeholder |
| File types | Proposal: PDF and DOCX |

## 13. Release 0.1 (this release) — what exists

- Landing page, sign-up, sign-in, password reset.
- Protected app with Home dashboard, Jobs for you (sample data, search, filters, save), My documents (layout), Applications board (saved jobs), Personalize (theme + job preferences).
- Demo mode so the site works before Supabase keys are added.
- `netlify.toml`, `.env.example`, placeholder `jobs` Netlify Function.
