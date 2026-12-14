// Background agents run (Netlify background function: up to 15 minutes, no timeout for slow steps).
// Two ways in:
//   1. "Run now" from the Agents page: the user's Supabase session token, at most once every 10 minutes.
//   2. The daily Conductor schedule (agents-daily): a daily key derived from the service role key, with a list of user ids.
// Netlify env (server-only): SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL (or VITE_SUPABASE_URL);
// optional ANTHROPIC_API_KEY (Coach, Tailor), ADZUNA_APP_ID + ADZUNA_APP_KEY (+ ADZUNA_COUNTRY, default us) for real jobs.
import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { runForUser } from '../lib/conductor.mjs'
import { conductorKey } from '../lib/conductorKey.mjs'

const UUID = /^[0-9a-f-]{36}$/i
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export default async (req) => {
  const env = process.env
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  if (req.method !== 'POST' || !env.SUPABASE_SERVICE_ROLE_KEY || !url) return
  const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  let userIds = []
  const key = req.headers.get('x-conductor-key') || ''
  if (key) {
    if (!same(key, conductorKey(env))) return
    let body
    try { body = await req.json() } catch { return }
    userIds = (Array.isArray(body.userIds) ? body.userIds : []).filter((id) => UUID.test(String(id))).slice(0, 200)
  } else {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
    if (!token) return
    const { data, error } = await db.auth.getUser(token)
    if (error || !data?.user) return
    const { data: s } = await db.from('agent_settings').select('last_run_at').eq('user_id', data.user.id).maybeSingle()
    if (s?.last_run_at && Date.now() - new Date(s.last_run_at).getTime() < 10 * 60 * 1000) return
    userIds = [data.user.id]
  }

  for (const id of userIds) {
    try {
      console.log('agents run', JSON.stringify(await runForUser(db, id, env)))
    } catch (e) {
      console.error('agents run failed', id, e.message)
    }
  }
}
