// Server side of Conductor, the orchestrator. Loads one user's data, gives the orchestrator its tools
// (job search, AI, daily limit), then saves findings, new jobs and the run's message log.
// Every query is scoped to that user's id; agents only ever write to that user's own rows.
import { scoutJobs } from './scout.mjs'
import { askClaude } from './claude.mjs'
import { systemFor } from './prompts.mjs'
import { enabledMap } from '../../src/lib/agents/catalog.js'
import { orchestrate } from '../../src/lib/agents/orchestrator.js'
import { userSkillText } from '../../src/lib/insights.js'

const jobText = (a) => `Job title: ${a.title}\nCompany: ${a.company}\nLocation: ${a.location || ''}\n\nJob description:\n${a.job_description || '(not provided; infer only from the title)'}`

export async function runForUser(db, userId, env = process.env) {
  const { data: profile } = await db.from('profiles').select('prefs, trial_ends_at').eq('id', userId).maybeSingle()
  if (!profile) return { userId, skipped: 'no profile' }
  if (profile.trial_ends_at && new Date(profile.trial_ends_at) < new Date()) return { userId, skipped: 'trial ended' }
  const prefs = profile.prefs || {}

  const { data: settings } = await db.from('agent_settings').select('enabled').eq('user_id', userId).maybeSingle()
  const on = enabledMap(settings?.enabled || {})
  const [{ data: docs }, { data: apps }] = await Promise.all([
    db.from('documents').select('kind, name, parsed_text').eq('user_id', userId),
    db.from('applications').select('*').eq('user_id', userId),
  ])
  const docText = (docs || []).filter((d) => d.parsed_text).map((d) => `### ${d.kind}: ${d.name}\n${d.parsed_text}`).join('\n\n').slice(0, 80000)
  const docsBlock = `<candidate_documents>\n${docText || '(none uploaded)'}\n</candidate_documents>`
  const limit = Number(env.AI_DAILY_LIMIT || 7)
  let source = 'sample'

  const tools = {
    scout: async () => {
      // Fantastic.jobs counts every request, so ask it at most once a day per user (the 24-hour window covers the day).
      if (env.FANTASTIC_JOBS_API_KEY) {
        const since = new Date(); since.setUTCHours(0, 0, 0, 0)
        const { data: today } = await db.from('scouted_jobs').select('id').eq('user_id', userId).eq('source', 'fantastic').gt('found_at', since.toISOString()).limit(1)
        if (today?.length) { source = 'fantastic'; return { source, jobs: [] } }
      }
      const r = await scoutJobs(prefs, env); source = r.source; return r
    },
    knownJobIds: async (ids) => {
      if (!ids.length) return new Set()
      const { data } = await db.from('scouted_jobs').select('id').eq('user_id', userId).in('id', ids)
      return new Set((data || []).map((r) => r.id))
    },
    hasEvent: async (key) => {
      const { data } = await db.from('agent_events').select('id').eq('user_id', userId).eq('dedupe_key', key).maybeSingle()
      return Boolean(data)
    },
    newOnly: async (events) => {
      const keys = events.map((e) => e.dedupe_key)
      if (!keys.length) return []
      const { data } = await db.from('agent_events').select('dedupe_key').eq('user_id', userId).in('dedupe_key', keys)
      const have = new Set((data || []).map((r) => r.dedupe_key))
      return events.filter((e) => !have.has(e.dedupe_key))
    },
    ai: env.ANTHROPIC_API_KEY ? {
      // Coach's automatic prep notes don't use the user's daily tailorings.
      coach: async (a) => (await askClaude({ env, system: systemFor('interview'), content: `${docsBlock}\n\n<job>\n${jobText(a)}\n</job>` })).text,
      // Tailor uses one daily tailoring per document; null means the limit is reached.
      tailor: async (a, kind) => {
        const { error } = await db.rpc('bump_ai_usage', { p_user: userId, p_limit: limit })
        if (error) return null
        return (await askClaude({ env, effort: 'medium', system: systemFor(kind), content: `${docsBlock}\n\n<job>\n${jobText(a)}\n</job>` })).text
      },
    } : null,
  }

  const { events, scouted, messages } = await orchestrate(
    { prefs, on, apps: apps || [], skillText: userSkillText(docs || [], prefs), hasDocs: Boolean(docText) },
    tools,
  )

  if (scouted.length) {
    const { error } = await db.from('scouted_jobs').upsert(scouted.map((j) => ({ user_id: userId, id: j.id, source, job: j, found_at: new Date().toISOString() })), { onConflict: 'user_id,id', ignoreDuplicates: true })
    if (error) console.error('scouted_jobs', error.message)
  }
  // Keep the feed fresh: drop jobs found more than 3 weeks ago.
  await db.from('scouted_jobs').delete().eq('user_id', userId).lt('found_at', new Date(Date.now() - 21 * 86400000).toISOString())

  // Newest first in the inbox should follow the briefing's order, so space timestamps by a millisecond.
  const t0 = Date.now()
  if (events.length) {
    const rows = events.map((e, i) => ({ user_id: userId, kind: 'info', created_at: new Date(t0 - i).toISOString(), ...e }))
    const { error } = await db.from('agent_events').upsert(rows, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true })
    if (error) console.error('agent_events', error.message)
  }
  const { error: runErr } = await db.from('agent_runs').insert({ user_id: userId, messages })
  if (runErr) console.error('agent_runs', runErr.message)
  // Keep the last 14 run logs.
  const { data: runs } = await db.from('agent_runs').select('id, created_at').eq('user_id', userId)
  const old = (runs || []).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(14)
  if (old.length) await db.from('agent_runs').delete().in('id', old.map((r) => r.id))
  await db.from('agent_settings').upsert({ user_id: userId, last_run_at: new Date().toISOString() }, { onConflict: 'user_id' })
  return { userId, added: events.length, scouted: scouted.length, messages: messages.length }
}
