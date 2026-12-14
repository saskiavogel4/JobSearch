import { supabase, isSupabaseConfigured } from './supabase.js'

let statusPromise = null
/** Is AI drafting switched on for this site? */
export function aiStatus() {
  if (!isSupabaseConfigured) return Promise.resolve({ configured: false })
  statusPromise ||= fetch('/.netlify/functions/ai-status')
    .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : { configured: false }))
    .catch(() => ({ configured: false }))
  return statusPromise
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Starts an AI draft in the background function and waits for the result.
 * Returns { text } or { notConfigured: true }; throws with a friendly message on errors.
 */
export async function runAi(task, applicationId, extra = {}) {
  const status = await aiStatus()
  if (!status.configured) return { notConfigured: true }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  const jobId = crypto.randomUUID()
  const res = await fetch('/.netlify/functions/ai-background', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...extra, task, applicationId, jobId }),
  })
  if (!res.ok && res.status !== 202) throw new Error('Could not start the AI draft. Please try again.')

  const started = Date.now()
  while (Date.now() - started < 4 * 60 * 1000) {
    await sleep(2500)
    const { data: job } = await supabase.from('ai_jobs').select('status, result, error').eq('id', jobId).maybeSingle()
    if (job?.status === 'done') return { text: job.result }
    if (job?.status === 'error') throw new Error(job.error || 'Something went wrong.')
  }
  throw new Error('This is taking longer than expected. Please try again in a moment.')
}
