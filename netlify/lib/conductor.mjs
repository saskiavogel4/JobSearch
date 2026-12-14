// Conductor: runs the background agents for one user, server-side with the service role.
// Every query is scoped to that user's id, and agents only write to that user's own rows.
import { scoutJobs } from './scout.mjs'
import { askClaude } from './claude.mjs'
import { TASKS } from './prompts.mjs'
import { enabledMap } from '../../src/lib/agents/catalog.js'
import { assessJob, coachTargets, keeperNudges, scoutSummary, tailorTargets } from '../../src/lib/agents/rules.js'
import { userSkillText } from '../../src/lib/insights.js'

const today = () => new Date().toISOString().slice(0, 10)
const MAX_TAILOR_PER_RUN = 2
const MAX_COACH_PER_RUN = 2

/** Insert events, skipping any the user already has (same dedupe_key). */
async function addEvents(db, userId, events) {
  if (!events.length) return 0
  // Newest first in the inbox should follow the order agents report in, so space timestamps by a millisecond.
  const t0 = Date.now()
  const rows = events.map((e, i) => ({ user_id: userId, kind: 'info', created_at: new Date(t0 - i).toISOString(), ...e }))
  const { data, error } = await db.from('agent_events').upsert(rows, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }).select('id')
  if (error) console.error('agent_events', error.message)
  return data?.length || 0
}

async function alreadyHas(db, userId, key) {
  const { data } = await db.from('agent_events').select('id').eq('user_id', userId).eq('dedupe_key', key).maybeSingle()
  return Boolean(data)
}

export async function runForUser(db, userId, env = process.env) {
  const log = { userId, agents: [] }
  const { data: profile } = await db.from('profiles').select('prefs, trial_ends_at').eq('id', userId).maybeSingle()
  if (!profile) return { ...log, skipped: 'no profile' }
  if (profile.trial_ends_at && new Date(profile.trial_ends_at) < new Date()) return { ...log, skipped: 'trial ended' }
  const prefs = profile.prefs || {}

  const { data: settings } = await db.from('agent_settings').select('enabled').eq('user_id', userId).maybeSingle()
  const on = enabledMap(settings?.enabled || {})
  const [{ data: docs }, { data: apps }] = await Promise.all([
    db.from('documents').select('kind, name, parsed_text').eq('user_id', userId),
    db.from('applications').select('*').eq('user_id', userId),
  ])
  const skillText = userSkillText(docs || [], prefs)
  const docText = (docs || []).filter((d) => d.parsed_text).map((d) => `### ${d.kind}: ${d.name}\n${d.parsed_text}`).join('\n\n').slice(0, 80000)
  const aiOn = Boolean(env.ANTHROPIC_API_KEY)
  const events = []

  // Scout, then Matchmaker, Sentinel and Compass on every new job.
  if (on.scout) {
    const { source, jobs } = await scoutJobs(prefs, env)
    const ids = jobs.map((j) => j.id)
    const { data: known } = ids.length ? await db.from('scouted_jobs').select('id').eq('user_id', userId).in('id', ids) : { data: [] }
    const knownIds = new Set((known || []).map((k) => k.id))
    const fresh = jobs.filter((j) => !knownIds.has(j.id)).map((j) => assessJob(j, skillText, prefs, on))
    if (fresh.length) {
      const { error } = await db.from('scouted_jobs').upsert(fresh.map((j) => ({ user_id: userId, id: j.id, source, job: j })), { onConflict: 'user_id,id', ignoreDuplicates: true })
      if (error) console.error('scouted_jobs', error.message)
      const { top, flagged, misfit } = scoutSummary(fresh, prefs)
      events.push({
        agent: 'scout', kind: 'jobs', dedupe_key: `scout:${today()}`,
        title: `${fresh.length} new ${fresh.length === 1 ? 'job' : 'jobs'} for you`,
        body: top.length ? `Best fits: ${top.map((j) => `${j.title} at ${j.company}${on.matchmaker ? ` (${j.match}% fit)` : ''}`).join('; ')}.` : 'Open Jobs for you to see them.',
        data: { jobIds: top.map((j) => j.id), source },
      })
      if (on.sentinel) {
        for (const j of flagged.slice(0, 5)) {
          const s = j.sentinel
          events.push({
            agent: 'sentinel', kind: 'warn', dedupe_key: `sentinel:${j.id}`,
            title: `${s.scamRisk !== 'low' ? 'Possible scam' : 'Possible ghost job'}: ${j.title} at ${j.company}`,
            body: [...s.scamReasons, ...s.ghostReasons].join('. ') + '.',
            data: { jobId: j.id },
          })
        }
      }
      if (on.compass && misfit.length) {
        events.push({
          agent: 'compass', kind: 'info', dedupe_key: `compass:${today()}`,
          title: `${misfit.length} new ${misfit.length === 1 ? 'job needs' : 'jobs need'} local work authorization`,
          body: `These ask for local work authorization (no visa sponsorship): ${misfit.slice(0, 4).map((j) => `${j.title} at ${j.company}`).join('; ')}. Use the work authorization filter in Jobs for you to hide them.`,
        })
      }
      log.agents.push(`scout:${fresh.length}`)
    }
    // Keep the feed fresh: drop jobs found more than 3 weeks ago.
    await db.from('scouted_jobs').delete().eq('user_id', userId).lt('found_at', new Date(Date.now() - 21 * 86400000).toISOString())
  }

  // Keeper: follow-ups, deadlines, interviews, stale saves.
  if (on.keeper) events.push(...keeperNudges(apps || []))

  // Coach: prep notes before an interview (does not use the daily tailorings).
  if (on.coach && aiOn) {
    for (const a of coachTargets(apps || []).slice(0, MAX_COACH_PER_RUN)) {
      const key = `coach:${a.id}:${String(a.interview_at).slice(0, 10)}`
      if (await alreadyHas(db, userId, key)) continue
      try {
        const job = `Job title: ${a.title}\nCompany: ${a.company}\nLocation: ${a.location || ''}\n\nJob description:\n${a.job_description || '(not provided; infer only from the title)'}`
        const { text } = await askClaude({ env, system: TASKS.interview.system, content: `<candidate_documents>\n${docText || '(none uploaded)'}\n</candidate_documents>\n\n<job>\n${job}\n</job>` })
        events.push({ agent: 'coach', kind: 'draft', application_id: a.id, dedupe_key: key, title: `Interview prep for ${a.title} at ${a.company}`, body: 'Your notes are ready. Then do a spoken practice round in Mock interview.', data: { markdown: text, practice: true } })
      } catch (e) { console.error('coach', e.message) }
    }
  }

  // Tailor (opt-in): drafts for jobs moved to "Preparing". Uses the daily tailorings, one per document.
  if (on.tailor && aiOn) {
    const targets = tailorTargets(apps || []).slice(0, MAX_TAILOR_PER_RUN)
    if (targets.length && !docText) {
      events.push({ agent: 'tailor', kind: 'warn', dedupe_key: `tailor:nodocs:${today()}`, title: 'Tailor needs your résumé', body: 'Upload your résumé in My documents so drafts are based on your real experience.' })
    }
    for (const a of docText ? targets : []) {
      const key = `tailor:${a.id}`
      if (await alreadyHas(db, userId, key)) continue
      const limit = Number(env.AI_DAILY_LIMIT || 7)
      const drafts = {}
      for (const kind of ['resume', 'cover_letter']) {
        const { error: limitErr } = await db.rpc('bump_ai_usage', { p_user: userId, p_limit: limit })
        if (limitErr) break
        try {
          const job = `Job title: ${a.title}\nCompany: ${a.company}\nLocation: ${a.location || ''}\n\nJob description:\n${a.job_description || '(not provided; infer only from the title)'}`
          const { text } = await askClaude({ env, effort: 'medium', system: TASKS[kind].system, content: `<candidate_documents>\n${docText}\n</candidate_documents>\n\n<job>\n${job}\n</job>` })
          drafts[kind] = text
        } catch (e) { console.error('tailor', e.message) }
      }
      if (drafts.resume || drafts.cover_letter) {
        events.push({ agent: 'tailor', kind: 'draft', application_id: a.id, dedupe_key: key, title: `Drafts ready for ${a.title} at ${a.company}`, body: 'Read every line, make it sound like you, then save it to My documents.', data: drafts })
      } else {
        events.push({ agent: 'tailor', kind: 'warn', dedupe_key: `tailor:limit:${today()}`, title: 'Tailor paused for today', body: `You’ve used today’s ${limit} AI tailorings. Tailor will pick this up tomorrow.` })
        break
      }
    }
  }

  log.added = await addEvents(db, userId, events)
  await db.from('agent_settings').upsert({ user_id: userId, last_run_at: new Date().toISOString() }, { onConflict: 'user_id' })
  return log
}
