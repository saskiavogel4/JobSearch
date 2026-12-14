// Conductor, the orchestrator. It is the one agent that talks to all the others: it plans the run,
// hands each agent's results to the next agent, collects their findings, and writes the daily briefing.
// Pure logic with no database or network access of its own: the server (netlify/lib/conductor.mjs) and
// demo mode (client.js) pass in "tools" for anything that touches the outside world.
import { assessJob, coachTargets, keeperNudges, tailorTargets } from './rules.js'
import { agentById } from './catalog.js'

const today = () => new Date().toISOString().slice(0, 10)
const name = (j) => `${j.title} at ${j.company}`
const TOP_PICK = 80

/**
 * @param ctx   { prefs, on (agent switches), apps, skillText, hasDocs }
 * @param tools {
 *   scout(): Promise<{ source, jobs }>            new listings (Scout's search)
 *   knownJobIds(ids): Promise<Set<string>>         jobs this user has already been shown
 *   hasEvent(key): Promise<boolean>                the user already has this finding
 *   newOnly(events): Promise<events>               drops findings the user already has
 *   ai: null | { coach(app): Promise<string>, tailor(app, kind): Promise<string|null> }  (null when AI is off;
 *        tailor returns null when the daily limit is reached)
 * }
 * @returns { events, scouted, messages, briefing }
 */
export async function orchestrate(ctx, tools) {
  const { prefs, on, apps = [], skillText, hasDocs } = ctx
  const messages = []
  const say = (from, to, text) => messages.push({ from, to, text, at: new Date().toISOString() })
  const events = []
  let scouted = []
  const picks = []

  const team = Object.keys(on).filter((id) => on[id] && id !== 'conductor')
  say('conductor', 'all', `Good morning, team. Working today: ${team.map((id) => agentById[id]?.name || id).join(', ')}.`)

  /* 1. Scout → Matchmaker, Sentinel, Compass */
  if (on.scout) {
    say('conductor', 'scout', 'Please look for new jobs that match the user’s roles and filters.')
    const { source, jobs } = await tools.scout()
    const known = await tools.knownJobIds(jobs.map((j) => j.id))
    const fresh = jobs.filter((j) => !known.has(j.id))
    say('scout', 'conductor', fresh.length ? `Found ${fresh.length} new ${fresh.length === 1 ? 'job' : 'jobs'} (${{ sample: 'sample listings', fantastic: 'from company career sites via Fantastic.jobs', adzuna: 'via Adzuna' }[source] || source}).` : 'Nothing new since last time.')

    if (fresh.length) {
      const checkers = ['matchmaker', 'sentinel', 'compass'].filter((id) => on[id])
      if (checkers.length) say('conductor', checkers.join(','), `Here are ${fresh.length} new jobs. Please score them and check them.`)
      scouted = fresh.map((j) => assessJob(j, skillText, prefs, on))

      if (on.matchmaker) {
        const strong = scouted.filter((j) => j.match >= TOP_PICK).length
        say('matchmaker', 'conductor', `Scored them. ${strong} ${strong === 1 ? 'is' : 'are'} a strong fit (${TOP_PICK}% or more).`)
      }
      const flagged = on.sentinel ? scouted.filter((j) => j.sentinel.scamRisk !== 'low' || j.sentinel.ghostRisk === 'high') : []
      if (on.sentinel) say('sentinel', 'conductor', flagged.length ? `${flagged.length} look risky: ${flagged.slice(0, 3).map(name).join('; ')}.` : 'No red flags.')
      const intl = ['intl_student', 'intl_worker'].includes(prefs.candidateType)
      const misfit = on.compass && intl ? scouted.filter((j) => !j.compass.fits) : []
      if (on.compass) say('compass', 'conductor', intl ? `${misfit.length} need local work authorization; the rest could work for the user.` : 'The user doesn’t need sponsorship, so nothing to filter out.')

      // Conductor decides what reaches the user.
      const safe = (j) => !j.sentinel || (j.sentinel.scamRisk === 'low' && j.sentinel.ghostRisk !== 'high')
      const eligible = (j) => !j.compass || j.compass.fits
      const ranked = [...scouted].filter((j) => safe(j) && eligible(j)).sort((a, b) => (b.match || 0) - (a.match || 0))
      picks.push(...ranked.filter((j) => !on.matchmaker || j.match >= TOP_PICK).slice(0, 3))
      events.push({
        agent: 'scout', kind: 'jobs', dedupe_key: `scout:${today()}`,
        title: `${fresh.length} new ${fresh.length === 1 ? 'job' : 'jobs'} for you`,
        body: ranked.length ? `Best fits: ${ranked.slice(0, 3).map((j) => `${name(j)}${on.matchmaker ? ` (${j.match}% fit)` : ''}`).join('; ')}.` : 'Open Jobs for you to see them.',
        data: { jobIds: ranked.slice(0, 3).map((j) => j.id), source },
      })
      for (const j of flagged.slice(0, 5)) {
        events.push({
          agent: 'sentinel', kind: 'warn', dedupe_key: `sentinel:${j.id}`,
          title: `${j.sentinel.scamRisk !== 'low' ? 'Possible scam' : 'Possible ghost job'}: ${name(j)}`,
          body: [...j.sentinel.scamReasons, ...j.sentinel.ghostReasons].join('. ') + '.',
          data: { jobId: j.id },
        })
      }
      if (misfit.length) {
        events.push({
          agent: 'compass', kind: 'info', dedupe_key: `compass:${today()}`,
          title: `${misfit.length} new ${misfit.length === 1 ? 'job needs' : 'jobs need'} local work authorization`,
          body: `These ask for local work authorization (no visa sponsorship): ${misfit.slice(0, 4).map(name).join('; ')}. Use the work authorization filter in Jobs for you to hide them.`,
        })
      }
      if (picks.length && on.connector) {
        say('conductor', 'connector', `Top picks today: ${picks.map(name).join('; ')}. I’ll suggest the user asks you for outreach drafts.`)
        say('connector', 'conductor', 'Ready when the user asks. I’ll only draft; the user sends.')
        events.push({
          agent: 'connector', kind: 'todo', dedupe_key: `connector:picks:${today()}`,
          title: `${picks.length} strong ${picks.length === 1 ? 'fit' : 'fits'} worth reaching out about after you apply`,
          body: `${picks.map((j) => `${name(j)} (${j.match}% fit)`).join('; ')}. Add one to your tracker, then use Tailor & prep → Networking → Find who to contact.`,
          data: { jobIds: picks.map((j) => j.id) },
        })
      }
    }
  }

  /* 2. Keeper reviews the tracker; Sentinel's warnings about tracked jobs go to Keeper */
  if (on.keeper) {
    say('conductor', 'keeper', `Please review the tracker (${apps.length} ${apps.length === 1 ? 'job' : 'jobs'}).`)
    const nudges = keeperNudges(apps)
    events.push(...nudges)
    const tracked = scouted.filter((j) => j.sentinel?.scamRisk && j.sentinel.scamRisk !== 'low' && apps.some((a) => a.job_ref === j.id))
    for (const j of tracked) {
      say('sentinel', 'keeper', `${name(j)} is in the user’s tracker and looks like a possible scam.`)
      const app = apps.find((a) => a.job_ref === j.id)
      events.push({ agent: 'keeper', kind: 'warn', application_id: app.id, dedupe_key: `keeper:scam:${app.id}`, title: `Be careful with ${name(j)}`, body: `We spotted: ${j.sentinel.scamReasons.join('; ')}. Check the company’s own careers page before sharing anything personal.` })
    }
    say('keeper', 'conductor', nudges.length ? `${nudges.length} ${nudges.length === 1 ? 'reminder' : 'reminders'} for the user.` : 'The tracker is in good shape.')
  }

  /* 3. Keeper → Coach (interviews soon) */
  const interviews = coachTargets(apps)
  if (on.coach && interviews.length) {
    say('keeper', 'coach', `Interview coming up: ${interviews.map((a) => `${a.title} at ${a.company}`).join('; ')}.`)
    if (!tools.ai) say('coach', 'conductor', 'AI isn’t set up yet, so I can’t write prep notes. The mock interview still works.')
    for (const a of tools.ai ? interviews.slice(0, 2) : []) {
      const key = `coach:${a.id}:${String(a.interview_at).slice(0, 10)}`
      if (await tools.hasEvent(key)) continue
      try {
        const markdown = await tools.ai.coach(a)
        events.push({ agent: 'coach', kind: 'draft', application_id: a.id, dedupe_key: key, title: `Interview prep for ${a.title} at ${a.company}`, body: 'Your notes are ready. Then do a spoken practice round in Mock interview.', data: { markdown, practice: true } })
        say('coach', 'conductor', `Prep notes ready for ${a.title} at ${a.company}.`)
      } catch { say('coach', 'conductor', `Couldn’t write notes for ${a.title} right now; I’ll try again next run.`) }
    }
  }

  /* 4. Keeper → Tailor (jobs being prepared) */
  const preparing = tailorTargets(apps)
  if (on.tailor && preparing.length) {
    say('keeper', 'tailor', `${preparing.length} ${preparing.length === 1 ? 'job is' : 'jobs are'} in "Preparing" without a tailored résumé.`)
    if (!tools.ai) say('tailor', 'conductor', 'AI isn’t set up yet, so I can’t draft.')
    else if (!hasDocs) {
      say('tailor', 'conductor', 'I need the user’s résumé first.')
      events.push({ agent: 'tailor', kind: 'warn', dedupe_key: `tailor:nodocs:${today()}`, title: 'Add your résumé for tailored drafts', body: 'Upload your résumé in My documents so drafts are based on your real experience.' })
    } else {
      for (const a of preparing.slice(0, 2)) {
        const key = `tailor:${a.id}`
        if (await tools.hasEvent(key)) continue
        const drafts = {}
        let limited = false
        for (const kind of ['resume', 'cover_letter']) {
          try {
            const text = await tools.ai.tailor(a, kind)
            if (text === null) { limited = true; break }
            drafts[kind] = text
          } catch { /* try the other one */ }
        }
        if (drafts.resume || drafts.cover_letter) {
          events.push({ agent: 'tailor', kind: 'draft', application_id: a.id, dedupe_key: key, title: `Drafts ready for ${a.title} at ${a.company}`, body: 'Read every line, make it sound like you, then save it to My documents.', data: drafts })
          say('tailor', 'conductor', `Drafted for ${a.title} at ${a.company}.`)
        }
        if (limited) {
          say('tailor', 'conductor', 'Daily AI limit reached; I’ll continue tomorrow.')
          events.push({ agent: 'tailor', kind: 'warn', dedupe_key: `tailor:limit:${today()}`, title: 'Tailored drafts paused for today', body: 'You’ve used today’s AI tailorings. We’ll pick this up tomorrow.' })
          break
        }
      }
    }
  }

  /* 5. Conductor's briefing: only what's new, the most important things first, at most 4 */
  const fresh = await tools.newOnly(events)
  const rank = (e) => (/^Deadline|^Interview coming/.test(e.title) ? 0 : e.agent === 'keeper' && /follow up/i.test(e.title) ? 1 : e.agent === 'connector' || e.agent === 'scout' ? 2 : e.kind === 'warn' ? 3 : e.kind === 'draft' ? 1 : 4)
  const top = [...fresh].sort((a, b) => rank(a) - rank(b)).slice(0, 4)
  const briefing = top.length
    ? { agent: 'conductor', kind: 'briefing', dedupe_key: `conductor:briefing:${Date.now()}`, title: 'Today’s briefing', body: top[0].title + (top.length > 1 ? `, plus ${top.length - 1} more below.` : '.'), data: { items: top.map((e) => ({ agent: e.agent, title: e.title })) } }
    : null
  say('conductor', 'user', briefing ? `Briefing ready: ${top.length} ${top.length === 1 ? 'thing' : 'things'} worth your attention today.` : 'Nothing new since the last run. All quiet.')

  return { events: briefing ? [briefing, ...fresh] : fresh, scouted, messages }
}
