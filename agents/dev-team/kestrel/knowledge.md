# Kestrel: knowledge

## Running the app for tests
```
npm run build
npx vite preview --port 4173   # serves dist/ at http://localhost:4173
```
Without `VITE_SUPABASE_*` set, the build runs in demo mode and stores everything in localStorage, which is what the live site does today.

## Core journeys
1. **Sign up**: `/signup`, fill email and password, submit (`form button.btn-primary`), land in `/app`.
2. **Jobs**: `/app/jobs` lists jobs with fit, scam and "New from Scout" tags; filters work; "Add to tracker" adds a row.
3. **Tracker**: `/app/tracker` shows the grouped columns (The job; Getting ready; Applying and after; Notes); status changes save; "Download Excel" saves `job-applications-<date>.xlsx`.
4. **Documents**: upload a PDF or Word file and see it listed.
5. **Tailor and prep**: the drawer opens from a tracker row; each tab works; the template fallback appears when AI isn't configured.
6. **Mock interview**: `/app/interview`, pick an interviewer, answer every question (use simulated speech in tests), get the score card at the end.
7. **Your updates**: the dashboard runs the background agents once a day and shows the briefing and updates (labelled by topic, never agent names); `/app/agents` redirects to the dashboard.
8. **My Account**: theme options apply immediately and survive a reload.

## Always check
- No console errors or page errors.
- Phone width 390px and desktop 1300px.
- Light and dark mode.
- Keyboard-only use of the changed screen.

## Known quirks
- The words-per-minute figure only shows when answers total 20 seconds or more.
- The interviewer highlight can look wrong in a screenshot mid-transition; check the DOM state.
