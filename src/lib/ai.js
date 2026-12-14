import { supabase, isSupabaseConfigured } from './supabase.js'

// Calls the AI Netlify Function with the user's session token. Returns { text } or { notConfigured: true }.
export async function runAi(task, applicationId) {
  if (!isSupabaseConfigured) return { notConfigured: true }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  let res
  try {
    res = await fetch('/.netlify/functions/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ task, applicationId }),
    })
  } catch {
    return { notConfigured: true }
  }
  const body = await res.json().catch(() => ({}))
  if (res.status === 503 || (res.ok && !body.text) || (res.status === 404 && !body.error)) return { notConfigured: true }
  if (!res.ok) throw new Error(body.error || 'Something went wrong.')
  return body
}
