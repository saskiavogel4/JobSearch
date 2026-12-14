// Agents in the browser: settings, the agent inbox, and jobs found by Scout.
// With Supabase, agents run on the server (daily, or "Run now"). In demo mode the rule-based
// agents run right here in the browser on the sample jobs, so the page can be tried without setup.
import { supabase, isSupabaseConfigured } from '../supabase.js'
import { sampleJobs } from '../sampleJobs.js'
import { listApplications, listDocuments } from '../db.js'
import { userSkillText } from '../insights.js'
import { enabledMap } from './catalog.js'
import { assessJob, keeperNudges, scoutSummary } from './rules.js'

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

export async function saveAgentEnabled(userId, enabled) {
  if (demo) { ls.set('stride.agentSettings', { ...ls.get('stride.agentSettings', {}), enabled }); return }
  const { data: existing } = await supabase.from('agent_settings').select('user_id').maybeSingle()
  const res = existing
    ? await supabase.from('agent_settings').update({ enabled, updated_at: new Date().toISOString() }).eq('user_id', userId)
    : await supabase.from('agent_settings').insert({ user_id: userId, enabled })
  if (res.error) throw res.error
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

/* ---------- Demo mode: rule-based agents in the browser ---------- */
async function runDemo(prefs) {
  await sleep(900)
  const settings = ls.get('stride.agentSettings', { enabled: {} })
  const on = enabledMap(settings.enabled)
  const [apps, docs] = await Promise.all([listApplications(), listDocuments()])
  const skillText = userSkillText(docs, prefs)
  const events = ls.get('stride.agentEvents', [])
  const added = []
  const keys = new Set(events.map((e) => e.dedupe_key))
  const add = (e) => { if (!keys.has(e.dedupe_key)) { keys.add(e.dedupe_key); added.push({ id: crypto.randomUUID(), created_at: new Date().toISOString(), read_at: null, kind: 'info', ...e }) } }
  const day = new Date().toISOString().slice(0, 10)

  if (on.scout) {
    const known = new Set(ls.get('stride.scouted', []).map((j) => j.id))
    const fresh = sampleJobs.filter((j) => !known.has(j.id)).map((j) => ({ ...assessJob({ ...j, source: 'Sample' }, skillText, prefs, on), foundAt: new Date().toISOString() }))
    if (fresh.length) {
      ls.set('stride.scouted', [...fresh, ...ls.get('stride.scouted', [])])
      const { top, flagged, misfit } = scoutSummary(fresh, prefs)
      add({ agent: 'scout', kind: 'jobs', dedupe_key: `scout:${day}`, title: `${fresh.length} new jobs for you`, body: `Best fits: ${top.map((j) => `${j.title} at ${j.company}${on.matchmaker ? ` (${j.match}% fit)` : ''}`).join('; ')}.` })
      if (on.sentinel) for (const j of flagged.slice(0, 5)) add({ agent: 'sentinel', kind: 'warn', dedupe_key: `sentinel:${j.id}`, title: `${j.sentinel.scamRisk !== 'low' ? 'Possible scam' : 'Possible ghost job'}: ${j.title} at ${j.company}`, body: [...j.sentinel.scamReasons, ...j.sentinel.ghostReasons].join('. ') + '.' })
      if (on.compass && misfit.length) add({ agent: 'compass', dedupe_key: `compass:${day}`, title: `${misfit.length} new jobs need local work authorization`, body: `These ask for local work authorization (no visa sponsorship): ${misfit.slice(0, 4).map((j) => `${j.title} at ${j.company}`).join('; ')}. Use the work authorization filter in Jobs for you to hide them.` })
    }
  }
  if (on.keeper) keeperNudges(apps).forEach(add)
  ls.set('stride.agentEvents', [...added, ...events].slice(0, 100))
  ls.set('stride.agentSettings', { ...settings, last_run_at: new Date().toISOString() })
  return { done: true }
}
