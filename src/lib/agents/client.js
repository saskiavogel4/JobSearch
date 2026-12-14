// Agents in the browser: the updates they post, jobs found by Scout, and the once-a-day run.
// Every agent is always on; users don't see or switch them.
// With Supabase, agents run on the server (daily, or "Run now"). In demo mode the rule-based
// agents run right here in the browser on the sample jobs, so the page can be tried without setup.
import { supabase, isSupabaseConfigured } from '../supabase.js'
import { sampleJobs } from '../sampleJobs.js'
import { listApplications, listDocuments } from '../db.js'
import { userSkillText } from '../insights.js'
import { enabledMap } from './catalog.js'
import { orchestrate } from './orchestrator.js'

const demo = !isSupabaseConfigured
const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function getAgentSettings() {
  if (demo) return ls.get('stride.agentSettings', { enabled: {}, last_run_at: null })
  const { data } = await supabase.from('agent_settings').select('enabled, last_run_at').maybeSingle()
  return data || { enabled: {}, last_run_at: null }
}

export async function listAgentEvents() {
  if (demo) return ls.get('stride.agentEvents', [])
  const { data, error } = await supabase.from('agent_events').select('*').order('created_at', { ascending: false }).limit(60)
  if (error) throw error
  return data
}

export async function markEventsRead(ids) {
  if (!ids.length) return
  const now = new Date().toISOString()
  if (demo) { ls.set('stride.agentEvents', ls.get('stride.agentEvents', []).map((e) => (ids.includes(e.id) ? { ...e, read_at: now } : e))); return }
  await supabase.from('agent_events').update({ read_at: now }).in('id', ids)
}

export async function deleteAgentEvent(id) {
  if (demo) { ls.set('stride.agentEvents', ls.get('stride.agentEvents', []).filter((e) => e.id !== id)); return }
  const { error } = await supabase.from('agent_events').delete().eq('id', id)
  if (error) throw error
}

export async function unreadAgentCount() {
  if (demo) return ls.get('stride.agentEvents', []).filter((e) => !e.read_at).length
  const { count } = await supabase.from('agent_events').select('id', { count: 'exact', head: true }).is('read_at', null)
  return count || 0
}

/** Jobs Scout has found for this user (already scored and checked by the other agents). */
export async function listScoutedJobs() {
  if (demo) return ls.get('stride.scouted', [])
  const { data } = await supabase.from('scouted_jobs').select('job, source, found_at').order('found_at', { ascending: false }).limit(200)
  return (data || []).map((r) => ({ ...r.job, foundAt: r.found_at }))
}

/** Starts a run and waits until it finishes (or a few minutes pass). */
export async function runAgentsNow(prefs) {
  if (demo) return runDemo(prefs)
  const before = (await getAgentSettings()).last_run_at
  if (before && Date.now() - new Date(before).getTime() < 10 * 60 * 1000) {
    throw new Error('Your agents ran less than 10 minutes ago. Give them a little break.')
  }
  const status = await fetch('/.netlify/functions/ai-status').then((r) => r.json()).catch(() => null)
  if (status && !status.agents) {
    console.warn('Background search is off: the server is missing SUPABASE_SERVICE_ROLE_KEY (Netlify env, Functions scope).')
    throw new Error('Job search isn’t switched on yet. Please try again later.')
  }
  const { data } = await supabase.auth.getSession()
  const res = await fetch('/.netlify/functions/agents-background', {
    method: 'POST',
    headers: { Authorization: `Bearer ${data.session?.access_token}` },
  })
  if (!res.ok && res.status !== 202) throw new Error('Could not start your agents. Please try again.')
  const started = Date.now()
  while (Date.now() - started < 4 * 60 * 1000) {
    await sleep(3000)
    const now = (await getAgentSettings()).last_run_at
    if (now && now !== before) return { done: true }
  }
  return { done: false }
}

/** Runs the helpers once a day when the app opens, if the daily run hasn't happened yet today.
 *  Calls onStart when a run begins; resolves true when a run finished. */
export async function ensureDailyRun(prefs, onStart = () => {}) {
  const last = (await getAgentSettings()).last_run_at
  if (last && new Date(last).toDateString() === new Date().toDateString()) return false
  onStart()
  try { return (await runAgentsNow(prefs)).done } catch { return false }
}

/** The orchestrator's latest run log: the messages the agents sent each other. */
export async function latestAgentRun() {
  if (demo) return ls.get('stride.agentRuns', [])[0] || null
  const { data } = await supabase.from('agent_runs').select('messages, created_at').order('created_at', { ascending: false }).limit(1).maybeSingle()
  return data
}

/* ---------- Demo mode: the same orchestrator, in the browser, with sample jobs and no AI ---------- */
async function runDemo(prefs) {
  await sleep(900)
  const settings = ls.get('stride.agentSettings', { enabled: {} })
  const [apps, docs] = await Promise.all([listApplications(), listDocuments()])
  const events = ls.get('stride.agentEvents', [])
  const keys = new Set(events.map((e) => e.dedupe_key))
  const { events: fresh, scouted, messages } = await orchestrate(
    { prefs, on: enabledMap(settings.enabled), apps, skillText: userSkillText(docs, prefs), hasDocs: docs.some((d) => d.parsed_text) },
    {
      scout: async () => ({ source: 'sample', jobs: sampleJobs.map((j) => ({ ...j, source: 'Sample' })) }),
      knownJobIds: async () => new Set(ls.get('stride.scouted', []).map((j) => j.id)),
      hasEvent: async (key) => keys.has(key),
      newOnly: async (list) => list.filter((e) => !keys.has(e.dedupe_key)),
      ai: null,
    },
  )
  const now = Date.now()
  if (scouted.length) ls.set('stride.scouted', [...scouted.map((j) => ({ ...j, foundAt: new Date(now).toISOString() })), ...ls.get('stride.scouted', [])])
  const added = fresh.map((e, i) => ({ id: crypto.randomUUID(), created_at: new Date(now - i).toISOString(), read_at: null, kind: 'info', ...e }))
  ls.set('stride.agentEvents', [...added, ...events].slice(0, 100))
  ls.set('stride.agentRuns', [{ messages, created_at: new Date(now).toISOString() }, ...ls.get('stride.agentRuns', [])].slice(0, 14))
  ls.set('stride.agentSettings', { ...settings, last_run_at: new Date(now).toISOString() })
  return { done: true }
}
