// AI helper (Netlify *background* function, so slow drafts don't time out): résumé and cover letter
// tailoring, interview prep and networking messages, grounded in the user's own documents and the job.
// Requires a signed-in user, an active free trial, and enforces a daily limit.
// The browser sends a job id; this function writes the result to public.ai_jobs, which the browser polls.
// Netlify env (server-only): ANTHROPIC_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL (or VITE_SUPABASE_URL),
// optional AI_DAILY_LIMIT (default 7). Accounts past their free trial are refused.
import { createClient } from '@supabase/supabase-js'
import { TASKS, systemFor } from '../lib/prompts.mjs'
import { askClaude, RateLimitError } from '../lib/claude.mjs'

// The hiring manager agent may search the web (about $0.01 per search, at most 5 per request) only when
// OUTREACH_WEB_SEARCH is "on" in Netlify. Otherwise it drafts messages and explains who to look for.
const webSearchOn = (env) => String(env.OUTREACH_WEB_SEARCH || '').toLowerCase() === 'on'



export default async (req) => {
  const env = process.env
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  if (req.method !== 'POST' || !env.ANTHROPIC_API_KEY || !env.SUPABASE_SERVICE_ROLE_KEY || !url) return

  const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  // 1. Who is asking? Verify the user's Supabase session token.
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return
  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !userData?.user) return
  const userId = userData.user.id

  let body
  try { body = await req.json() } catch { return }
  const jobId = String(body.jobId || '')
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) return
  const appId = String(body.applicationId || '')
  const task = TASKS[body.task]

  const { error: insertErr } = await admin.from('ai_jobs').insert({
    id: jobId, user_id: userId, task: String(body.task).slice(0, 30), application_id: /^[0-9a-f-]{36}$/i.test(appId) ? appId : null,
  })
  if (insertErr) { console.error('ai_jobs insert', insertErr.message); return }
  const fail = (error) => admin.from('ai_jobs').update({ status: 'error', error }).eq('id', jobId)
  const done = (result) => admin.from('ai_jobs').update({ status: 'done', result }).eq('id', jobId)

  if (!task) return fail('Unknown request.')

  // 2. Load the job and the user's documents server-side (never trust client-sent text for these).
  const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '')
  let app = null
  if (/^[0-9a-f-]{36}$/i.test(appId)) {
    const { data } = await admin.from('applications').select('*').eq('id', appId).eq('user_id', userId).maybeSingle()
    app = data
  }
  if (!app && task.mock) {
    // Mock interview without a tracked job: a general interview for the role and industry the user picked.
    app = { title: clip(body.role, 120) || 'Entry-level role', company: '', location: '', job_description: clip(body.industry, 120) ? `Industry: ${clip(body.industry, 120)}` : '' }
  }
  if (!app) return fail('Job not found in your tracker.')
  const { data: docs } = await admin.from('documents').select('kind, name, parsed_text').eq('user_id', userId)
  const docText = (docs || []).filter((d) => d.parsed_text).map((d) => `### ${d.kind}: ${d.name}\n${d.parsed_text}`).join('\n\n').slice(0, 80000)
  if (!docText && !task.mock) return fail('Upload your résumé (PDF, Word or text) in My documents first, so everything is based on your real experience.')

  // 3. Free trial still active?
  const { data: profile } = await admin.from('profiles').select('trial_ends_at').eq('id', userId).maybeSingle()
  if (profile?.trial_ends_at && new Date(profile.trial_ends_at) < new Date()) {
    return fail('Your 7-day free trial has ended. Paid plans are coming soon.')
  }

  // 4. Daily limit (a whole mock interview counts once, when feedback is requested).
  const limit = Number(env.AI_DAILY_LIMIT || 7)
  if (task.countsTowardLimit !== false) {
    const { error: limitErr } = await admin.rpc('bump_ai_usage', { p_user: userId, p_limit: limit })
    if (limitErr) return fail(`You've used all ${limit} AI tailorings for today. They reset at midnight (UTC).`)
  }

  // 5. Ask Claude.
  let extra = ''
  if (body.task === 'mock_questions') {
    const n = Math.min(10, Math.max(3, Number(body.count) || 6))
    const style = clip(body.style, 80)
    extra = `\n\nWrite exactly ${n} questions.${style ? `\nInterviewer speaking style: ${style}.` : ''}`
  }
  if (body.task === 'mock_feedback') {
    const turns = Array.isArray(body.transcript) ? body.transcript.slice(0, 12) : []
    if (!turns.length) return fail('No answers were recorded.')
    extra = '\n\n<interview_transcript>\n' + turns.map((t, i) => `Q${i + 1}: ${clip(t.q, 400)}\nA${i + 1}: ${clip(t.a, 3000) || '(no answer)'}`).join('\n\n') + '\n</interview_transcript>'
  }
  const search = task.webSearch && webSearchOn(env)
  if (task.webSearch && !search) extra += '\n\nWeb search is not available for this request, so do not name specific people. Describe the role titles to look for and how to find them, then write the drafts with [Name].'
  const job = `Job title: ${app.title}\nCompany: ${app.company}\nLocation: ${app.location || ''}\nJob link: ${app.job_url || ''}\nContact: ${app.contact || ''}\n\nJob description:\n${app.job_description || '(not provided; infer only from the title)'}`
  try {
    const { text, sources } = await askClaude({
      env,
      system: systemFor(body.task),
      effort: ['resume', 'cover_letter', 'mock_feedback', 'outreach'].includes(body.task) ? 'medium' : 'low',
      schema: task.schema,
      tools: search ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] : undefined,
      content: `<candidate_documents>\n${docText || '(none uploaded)'}\n</candidate_documents>\n\n<job>\n${job}\n</job>${extra}`,
    })
    const withSources = search && sources.length
      ? `${text}\n\n## Sources\n${sources.slice(0, 8).map((x) => `- [${x.title.replace(/[[\]]/g, '')}](${x.url})`).join('\n')}`
      : text
    return done(withSources)
  } catch (e) {
    console.error('Anthropic error', e?.status, e?.message)
    if (e?.refusal) return fail('This request could not be completed. Try editing the job description.')
    if (e instanceof RateLimitError) return fail('The AI service is busy. Try again in a minute.')
    return fail('The AI service had a problem. Try again shortly.')
  }
}
