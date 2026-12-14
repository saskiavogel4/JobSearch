// Scheduled Netlify Function: once a day, sends each opted-in user a push notification
// with their new job matches and any follow-ups that are due.
// Needs (Netlify env, server-only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@example.com).
import { createClient } from '@supabase/supabase-js'
import { sendNotification, setVapidDetails } from 'web-push'
import { sampleJobs } from '../../src/lib/sampleJobs.js'
import { applyFilters, defaultFilters } from '../../src/lib/jobFilters.js'

export const config = { schedule: '0 13 * * *' } // every day at 13:00 UTC (8 AM Eastern)

export default async () => {
  const env = process.env
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const missing = ['SUPABASE_SERVICE_ROLE_KEY', 'VAPID_PRIVATE_KEY'].filter((k) => !env[k])
  const vapidPublic = env.VAPID_PUBLIC_KEY || env.VITE_VAPID_PUBLIC_KEY
  if (!url || !vapidPublic || missing.length) {
    console.log('daily-digest skipped: missing env', { url: !!url, vapidPublic: !!vapidPublic, missing })
    return new Response('not configured', { status: 200 })
  }
  setVapidDetails(env.VAPID_SUBJECT || 'mailto:admin@example.com', vapidPublic, env.VAPID_PRIVATE_KEY)
  const db = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  const { data: profiles, error } = await db.from('profiles').select('id, prefs').eq('notify_daily', true)
  if (error) throw error
  const today = new Date().toISOString().slice(0, 10)
  let sent = 0

  for (const p of profiles) {
    const prefs = p.prefs || {}
    const filters = { ...defaultFilters(prefs), ...(prefs.savedFilters || {}), posted: '1', q: '' }
    const newJobs = applyFilters(sampleJobs, filters)
    const { data: due } = await db
      .from('applications').select('id').eq('user_id', p.id)
      .in('status', ['Applied', 'Interviewing']).lte('follow_up', today)
    const parts = []
    if (newJobs.length) parts.push(`${newJobs.length} new ${newJobs.length === 1 ? 'match' : 'matches'} today`)
    if (due?.length) parts.push(`${due.length} follow-up${due.length === 1 ? '' : 's'} due`)
    if (!parts.length) continue

    const payload = JSON.stringify({
      title: 'Your daily job update',
      body: `${parts.join(' · ')}. Tap to take a look.`,
      url: newJobs.length ? '/app/jobs' : '/app/tracker',
    })
    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', p.id)
    for (const s of subs || []) {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload)
        sent++
      } catch (e) {
        // 404/410 means the device unsubscribed: clean it up.
        if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subscriptions').delete().eq('id', s.id)
        else console.error('push failed', e.statusCode, e.body)
      }
    }
  }
  console.log(`daily-digest sent ${sent} notifications`)
  return new Response(`sent ${sent}`)
}
