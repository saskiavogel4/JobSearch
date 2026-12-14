// Conductor schedule: every morning, starts the background agents for everyone whose free trial is active.
// The work itself happens in agents-background (scheduled functions must finish within 30 seconds).
import { createClient } from '@supabase/supabase-js'
import { conductorKey } from '../lib/conductorKey.mjs'

export const config = { schedule: '0 11 * * *' } // 11:00 UTC = 6 AM US Eastern

export default async () => {
  const env = process.env
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const site = env.URL // set by Netlify: the site's main address
  if (!url || !env.SUPABASE_SERVICE_ROLE_KEY || !site) {
    console.log('agents-daily skipped: missing env')
    return new Response('not configured')
  }
  const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const { data: users, error } = await db.from('profiles').select('id').gt('trial_ends_at', new Date().toISOString()).limit(5000)
  if (error) throw error
  const ids = users.map((u) => u.id)
  for (let i = 0; i < ids.length; i += 50) {
    await fetch(`${site}/.netlify/functions/agents-background`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-conductor-key': conductorKey(env) },
      body: JSON.stringify({ userIds: ids.slice(i, i + 50) }),
    })
  }
  console.log(`agents-daily started ${ids.length} users`)
  return new Response('ok')
}
