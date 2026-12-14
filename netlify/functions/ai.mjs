// AI helper: interview prep questions and networking messages, grounded in the user's own
// documents and the job description. Requires a signed-in user and enforces a daily limit.
// Netlify env (server-only): ANTHROPIC_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL (or VITE_SUPABASE_URL),
// optional AI_DAILY_LIMIT (default 20).
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

const MODEL = 'claude-opus-5-5'

const TASKS = {
  interview: {
    system:
      'You are a supportive career coach for recent graduates. Write interview preparation for the job described. ' +
      'Use ONLY facts from the candidate\'s documents when suggesting answers; never invent experience, employers, numbers or degrees. ' +
      'If the documents lack something the job asks for, say so plainly and suggest how to address it honestly. ' +
      'Format in Markdown: "## Likely questions" (8 questions: mix of behavioral, role-specific and motivation), each with a 1-2 sentence ' +
      '"How to answer" hint that points to a specific real item from the documents; then "## Questions to ask them" (4); then "## Gaps to prepare for" (up to 3). Keep it under 600 words.',
  },
  networking: {
    system:
      'You write short, warm, natural LinkedIn messages for a recent graduate. Use ONLY facts from the candidate\'s documents. ' +
      'Never invent shared connections, schools or experience. Write three versions in Markdown under headings: ' +
      '"## Connection request (under 300 characters)", "## Message to a recruiter", "## Message to an alum or employee (asking for a 15-minute chat)". ' +
      'Each message under 120 words, no buzzwords, no exclamation-mark overload, sounds like a real person.',
  },
}

const json = (status, body) => Response.json(body, { status })

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST' })
  const env = process.env
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  if (!env.ANTHROPIC_API_KEY || !env.SUPABASE_SERVICE_ROLE_KEY || !url) {
    return json(503, { error: 'not_configured' })
  }

  // 1. Who is asking? Verify the user's Supabase session token.
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return json(401, { error: 'Please sign in.' })
  const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !userData?.user) return json(401, { error: 'Please sign in again.' })
  const userId = userData.user.id

  // 2. Validate input.
  let body
  try { body = await req.json() } catch { return json(400, { error: 'Bad request' }) }
  const task = TASKS[body.task]
  if (!task) return json(400, { error: 'Unknown task' })
  const appId = String(body.applicationId || '')

  // 3. Load the application and the user's documents server-side (never trust client-sent text).
  const { data: app } = await admin.from('applications').select('*').eq('id', appId).eq('user_id', userId).maybeSingle()
  if (!app) return json(404, { error: 'Application not found' })
  const { data: docs } = await admin.from('documents').select('kind, name, parsed_text').eq('user_id', userId)
  const docText = (docs || []).filter((d) => d.parsed_text).map((d) => `### ${d.kind}: ${d.name}\n${d.parsed_text}`).join('\n\n').slice(0, 80000)
  if (!docText) return json(400, { error: 'Upload your résumé (PDF, Word or text) first so the suggestions are based on your real experience.' })

  // 4. Daily limit.
  const limit = Number(env.AI_DAILY_LIMIT || 20)
  const { error: limitErr } = await admin.rpc('bump_ai_usage', { p_user: userId, p_limit: limit })
  if (limitErr) return json(429, { error: `You've reached today's limit of ${limit} AI drafts. It resets tomorrow.` })

  // 5. Ask Claude.
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  const job = `Job title: ${app.title}\nCompany: ${app.company}\nLocation: ${app.location || ''}\nContact: ${app.contact || ''}\n\nJob description:\n${app.job_description || '(not provided; infer only from the title)'}`
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: task.system,
      messages: [{ role: 'user', content: `<candidate_documents>\n${docText}\n</candidate_documents>\n\n<job>\n${job}\n</job>` }],
    })
    if (response.stop_reason === 'refusal') return json(422, { error: 'This request could not be completed. Try editing the job description.' })
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
    return json(200, { text })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(429, { error: 'The AI service is busy. Try again in a minute.' })
    if (e instanceof Anthropic.APIError) {
      console.error('Anthropic error', e.status, e.message)
      return json(502, { error: 'The AI service had a problem. Try again shortly.' })
    }
    throw e
  }
}
