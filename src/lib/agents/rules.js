// Rule-based agents. Plain functions with no network access, used by the server and by demo mode.
import { ghostSignals, matchJob, visaInfo } from '../insights.js'

const day = 86400000
const iso = (d) => d.toISOString().slice(0, 10)

/* ---------- Sentinel: ghost jobs and scams ---------- */
const SCAM_PATTERNS = [
  [/(pay|send|deposit|purchase).{0,40}(fee|training|equipment|starter kit|check)/i, 'Asks you to pay or handle money'],
  [/(telegram|whatsapp|signal app|google chat|hangouts)/i, 'Asks you to talk on a messaging app'],
  [/(wire transfer|gift card|bitcoin|crypto(currency)? wallet|zelle|cash ?app)/i, 'Mentions payments a real employer wouldn’t'],
  [/(\$\s?\d{3,}[,\d]*\s*(per|a|\/)\s*(day|week))|(earn up to \$)/i, 'Pay sounds too good to be true'],
  [/(no (experience|interview) (needed|required)).{0,80}(immediate|same day|start today)/i, 'Hires instantly without an interview'],
  [/(ssn|social security number|bank account (number|details)).{0,40}(before|to apply|application)/i, 'Asks for bank or ID details up front'],
]

export function sentinelCheck(job) {
  const ghost = ghostSignals(job)
  const text = `${job.title} ${job.description || ''}`
  const scam = SCAM_PATTERNS.filter(([re]) => re.test(text)).map(([, why]) => why)
  if (/@(gmail|yahoo|outlook|hotmail)\.com/i.test(job.description || '') && !/@(gmail|yahoo|outlook|hotmail)\.com/i.test(job.company || '')) scam.push('Uses a personal email address')
  return { ghostRisk: ghost.risk, ghostReasons: ghost.reasons, scamRisk: scam.length >= 2 ? 'high' : scam.length ? 'some' : 'low', scamReasons: scam }
}

/* ---------- Compass: visa and work authorization ---------- */
export function compassCheck(job, prefs = {}) {
  const t = (job.description || '').toLowerCase()
  const notes = []
  let level = visaInfo(job).level
  if (/(will not|won['’]t|unable to|cannot|does not|do not|no) (provide |offer )?(visa )?sponsor/.test(t) || /without (the need for )?(current or future )?sponsorship/.test(t)) {
    level = 'none'; notes.push('Says it does not sponsor visas')
  } else if (/(visa sponsorship|h-?1b|sponsor(ship)? (is )?available|will sponsor)/.test(t)) {
    if (level === 'none') level = 'sponsor'
    notes.push('Mentions visa sponsorship')
  }
  if (/(opt|cpt|stem opt)\b/.test(t) && level !== 'none') { level = level === 'sponsor' ? level : 'opt'; notes.push('Mentions OPT / CPT') }
  if (/(u\.?s\.? citizen(ship)?|security clearance|green card holders? only)/.test(t)) { level = 'none'; notes.push('Requires citizenship, a green card or a clearance') }
  const international = ['intl_student', 'intl_worker'].includes(prefs.candidateType)
  const fits = !international || level !== 'none'
  const label = { sponsor: 'Sponsorship possible', opt: 'OPT / CPT friendly', intl: 'Open internationally', none: 'Local work authorization needed' }[level]
  return { level, label, notes, fits }
}

/* ---------- Matchmaker + Sentinel + Compass together for one job ---------- */
export function assessJob(job, skillText, prefs, enabled) {
  const out = { ...job }
  if (enabled.matchmaker) { const m = matchJob(job, skillText, prefs); out.match = m.score; out.missing = m.missing; out.personalized = m.personalized }
  if (enabled.sentinel) out.sentinel = sentinelCheck(job)
  if (enabled.compass) out.compass = compassCheck(job, prefs)
  return out
}

/* ---------- Keeper: tracker nudges ---------- */
export function keeperNudges(apps, now = new Date()) {
  const today = iso(now)
  const soon = iso(new Date(now.getTime() + 3 * day))
  const out = []
  for (const a of apps) {
    const name = `${a.title || 'a job'}${a.company ? ` at ${a.company}` : ''}`
    if (a.follow_up && a.follow_up <= today && ['Applied', 'Interviewing'].includes(a.status)) {
      out.push({ agent: 'keeper', kind: 'todo', title: `Time to follow up on ${name}`, body: 'A short, friendly check-in a week after applying keeps you on their radar. The Networking tab in Tailor & prep has a draft.', application_id: a.id, dedupe_key: `keeper:follow:${a.id}:${a.follow_up}` })
    }
    if (a.deadline && a.deadline >= today && a.deadline <= soon && ['Saved', 'Preparing'].includes(a.status)) {
      out.push({ agent: 'keeper', kind: 'warn', title: `Deadline ${a.deadline === today ? 'today' : `on ${a.deadline}`}: ${name}`, body: 'Apply before it closes. Tailor & prep can draft your résumé and cover letter.', application_id: a.id, dedupe_key: `keeper:deadline:${a.id}:${a.deadline}` })
    }
    if (a.interview_at) {
      const t = new Date(a.interview_at).getTime()
      if (t > now.getTime() && t - now.getTime() < 2 * day) {
        out.push({ agent: 'keeper', kind: 'todo', title: `Interview coming up: ${name}`, body: `It’s on ${new Date(a.interview_at).toLocaleString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. Add it to your calendar and do a practice round.`, application_id: a.id, dedupe_key: `keeper:interview:${a.id}:${iso(new Date(a.interview_at))}` })
      }
    }
    if (a.status === 'Saved' && a.date_added && a.date_added <= iso(new Date(now.getTime() - 7 * day))) {
      out.push({ agent: 'keeper', kind: 'info', title: `Still interested in ${name}?`, body: 'You saved it over a week ago. Apply, or remove it to keep your tracker tidy.', application_id: a.id, dedupe_key: `keeper:stale:${a.id}` })
    }
  }
  return out
}

/** Applications that Coach should prepare for (interview within 3 days). */
export function coachTargets(apps, now = new Date()) {
  return apps.filter((a) => {
    if (!a.interview_at) return false
    const t = new Date(a.interview_at).getTime() - now.getTime()
    return t > 0 && t < 3 * day
  })
}

/** Applications that Tailor should draft for. */
export const tailorTargets = (apps) => apps.filter((a) => a.status === 'Preparing' && !a.resume_doc_id)

/** Daily summary from Scout/Matchmaker/Sentinel/Compass. */
export function scoutSummary(jobs, prefs) {
  const fresh = jobs.filter((j) => !j.sentinel || (j.sentinel.scamRisk !== 'high'))
  const top = [...fresh].sort((a, b) => (b.match || 0) - (a.match || 0)).slice(0, 3)
  const flagged = jobs.filter((j) => j.sentinel && (j.sentinel.scamRisk !== 'low' || j.sentinel.ghostRisk === 'high'))
  const misfit = ['intl_student', 'intl_worker'].includes(prefs.candidateType) ? jobs.filter((j) => j.compass && !j.compass.fits) : []
  return { top, flagged, misfit }
}
