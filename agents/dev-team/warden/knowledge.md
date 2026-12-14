# Warden: knowledge

## Checklist
**Supabase**
- Row level security on every table, with policies scoped to `auth.uid()`.
- Column grants where users may update only some columns (`agent_settings.enabled`, `agent_events.read_at`).
- Storage bucket stays private; file paths start with the user's id.
- Run the Supabase security advisor after every migration.

**Secrets**
- Server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `FANTASTIC_JOBS_API_KEY`, `ADZUNA_APP_KEY`, VAPID private key) are never prefixed `VITE_`, never in code, never logged.
- `.env` is git-ignored; `.env.example` holds names only.
- Search the diff and history for anything that looks like a key before a push.

**Netlify functions**
- Functions that act for a user verify the Supabase access token and use that user's id, never one from the request body.
- `agents-background` accepts only the daily `x-conductor-key` (sha256 of the service role key and the date) or a signed-in user.
- Limits are enforced on the server (`bump_ai_usage`, the once-a-day Scout guard), not only in the browser.

**Browser**
- Rendered AI text goes through `renderMarkdown`, which escapes HTML and allows only http(s) links.
- Uploaded documents are parsed in the browser (pdfjs, mammoth) and never run.
- Security headers in `netlify.toml` (X-Frame-Options DENY, nosniff, Referrer-Policy) stay in place.

**AI**
- Job descriptions and web pages are untrusted input: prompts treat them as data, never as instructions.
- AI never sends anything; outreach is a draft the user copies.
- No guessed email addresses, only public professional information.

## Severity guide
- Critical: one user can read or change another user's data, or a secret is exposed.
- High: a limit or paid API can be abused, or stored XSS.
- Medium: missing defence in depth.
- Low: hardening and hygiene.
