// The background agents. Shared by the app and the server.
export const AGENTS = [
  { id: 'conductor', name: 'Conductor', role: 'Orchestrator', icon: 'logo', defaultOn: true, locked: true,
    does: 'Leads the team: plans each run, passes work from one agent to the next, decides what is worth your attention, and writes your daily briefing. Respects your free trial and daily limits, and keeps your data private to you.' },
  { id: 'scout', name: 'Scout', role: 'Job finder', icon: 'search', defaultOn: true,
    does: 'Searches job listings every morning using your roles, location and filters, and adds fresh matches to Jobs for you.' },
  { id: 'matchmaker', name: 'Matchmaker', role: 'Fit scorer', icon: 'chart', defaultOn: true,
    does: 'Compares every new job with your documents and skills, scores the fit, and lists the skills you are missing.' },
  { id: 'sentinel', name: 'Sentinel', role: 'Ghost job and scam checker', icon: 'shield', defaultOn: true,
    does: 'Flags postings that look stale, reposted, vague, or like a scam (for example asking you to pay or to chat on an app).' },
  { id: 'compass', name: 'Compass', role: 'Visa and eligibility checker', icon: 'pin', defaultOn: true,
    does: 'Reads each posting for sponsorship and work authorization rules, and warns you when a job does not fit your situation.' },
  { id: 'keeper', name: 'Keeper', role: 'Tracker assistant', icon: 'table', defaultOn: true,
    does: 'Watches your tracker and nudges you about follow-ups, deadlines, upcoming interviews, and saved jobs you have not acted on.' },
  { id: 'coach', name: 'Coach', role: 'Interview coach', icon: 'mic', defaultOn: true, ai: true,
    does: 'When an interview is 3 days away or less, writes prep notes for that job and invites you to do a spoken mock interview.' },
  { id: 'tailor', name: 'Tailor', role: 'Résumé and cover letter writer', icon: 'sparkle', defaultOn: true, ai: true, usesLimit: true,
    does: 'When you move a job to "Preparing", drafts an ATS-friendly résumé and cover letter from your own documents. Uses your daily AI tailorings.' },
  { id: 'connector', name: 'Connector', role: 'Hiring manager outreach', icon: 'heart', defaultOn: true, ai: true, usesLimit: true, onDemand: true,
    does: 'On request, works out which role most likely hires for the job (the hiring manager or a similar role), shows you how to find that person, and drafts a short message for you to send yourself. It never sends anything.' },
]

export const agentById = Object.fromEntries(AGENTS.map((a) => [a.id, a]))

/** Every agent always runs in the background (the owner removed the on/off switches).
 *  Saved settings are ignored; the argument is kept so older callers still work. */
export function enabledMap() {
  return Object.fromEntries(AGENTS.map((a) => [a.id, true]))
}

/** What users see instead of agent names: the kind of update, not who made it. */
export const UPDATE_LABEL = {
  conductor: 'Daily briefing', scout: 'New jobs', matchmaker: 'Best fits', sentinel: 'Heads-up', compass: 'Work authorization',
  keeper: 'Your tracker', coach: 'Interview prep', tailor: 'Tailored drafts', connector: 'Top picks',
}
