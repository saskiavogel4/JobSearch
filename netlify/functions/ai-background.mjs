// AI helper (Netlify *background* function, so slow drafts don't time out): résumé and cover letter
// tailoring, interview prep and networking messages, grounded in the user's own documents and the job.
// Requires a signed-in user, an active free trial, and enforces a daily limit.
// The browser sends a job id; this function writes the result to public.ai_jobs, which the browser polls.
// Netlify env (server-only): ANTHROPIC_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL (or VITE_SUPABASE_URL),
// optional AI_DAILY_LIMIT (default 7). Accounts past their free trial are refused.
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

const MODEL = 'claude-opus-5-5'

const TASKS = {
  resume: {
    system:
      'You tailor a recent graduate\'s résumé to one job. Use ONLY facts found in the candidate\'s documents: never invent employers, titles, dates, ' +
      'degrees, tools, metrics or achievements. You may reorder, select, and rephrase real content, and use the job\'s wording where it honestly ' +
      'describes the candidate\'s real experience. Output an ATS-friendly résumé in Markdown: single column, no tables, no icons, no images. ' +
      'Sections in this order when the documents support them: name and contact line, "## Summary" (2-3 lines aimed at this job), "## Skills", ' +
      '"## Experience", "## Projects", "## Education", "## Certifications". Bullets start with strong verbs and keep any real numbers. ' +
      'Keep it to about one page. After the résumé add "## Notes for you" with 3-5 bullets: what you emphasized and why, and any job requirement ' +
      'the documents do not show (so the candidate can add it only if true).',
  },
  cover_letter: {
    system:
      'You write a cover letter for a recent graduate applying to one job. Use ONLY facts from the candidate\'s documents; never invent ' +
      'experience, numbers, names or connections. 250-350 words, 3-4 short paragraphs, warm and specific, plain language, no clichés such as ' +
      '"I am thrilled" or "leverage synergies". Open with the role and one genuine reason for interest in this company based on the job text; ' +
      'connect two or three real experiences to the job\'s needs; close with a simple call to action. Use [Hiring Manager] if no name is known. ' +
      'Output Markdown: the letter only, then "## Notes for you" with up to 3 bullets on anything to personalize.',
  },
  mock_questions: {
    mock: true,
    countsTowardLimit: false,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['questions'],
      properties: { questions: { type: 'array', items: { type: 'string' } } },
    },
    system:
      'You are a friendly, encouraging hiring manager running a spoken mock interview for a recent graduate. ' +
      'Write interview questions tailored to the job, the company and its industry. Mix: one warm-up ("tell me about yourself" style), ' +
      'behavioral questions, role- and industry-specific questions, and one motivation question. Questions must be natural to say out loud, ' +
      'one sentence each (two at most), no lists, no parentheses, no abbreviations a voice would stumble on. ' +
      'If candidate documents are provided, you may reference real items from them (e.g. a named project) in one or two questions. ' +
      'Return exactly the number of questions requested.',
  },
  mock_feedback: {
    mock: true,
    countsTowardLimit: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['score', 'summary', 'strengths', 'improvements', 'answers'],
      properties: {
        score: { type: 'integer', description: 'Overall readiness 1-10' },
        summary: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        improvements: { type: 'array', items: { type: 'string' } },
        answers: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['question', 'went_well', 'to_improve', 'stronger_answer_idea'],
            properties: {
              question: { type: 'string' },
              went_well: { type: 'string' },
              to_improve: { type: 'string' },
              stronger_answer_idea: { type: 'string' },
            },
          },
        },
      },
    },
    system:
      'You are a kind, honest interview coach giving feedback after a spoken mock interview for a recent graduate. ' +
      'Answers were transcribed by speech recognition, so ignore small transcription errors and missing punctuation. ' +
      'Judge structure (situation, task, action, result), relevance to this job, specificity, and confidence. Be encouraging but concrete. ' +
      'strengths: 2-4 items. improvements: 2-4 actionable items. For each answer: one sentence on what went well, one on what to improve, ' +
      'and a stronger-answer idea that uses ONLY facts the candidate said or that appear in their documents (never invent experience). ' +
      'If an answer is empty, say so gently. summary: 2-3 sentences, warm and direct. score: overall readiness from 1 to 10.',
  },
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
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  let extra = ''
  if (body.task === 'mock_questions') {
    const n = Math.min(10, Math.max(3, Number(body.count) || 6))
    extra = `\n\nWrite exactly ${n} questions.`
  }
  if (body.task === 'mock_feedback') {
    const turns = Array.isArray(body.transcript) ? body.transcript.slice(0, 12) : []
    if (!turns.length) return fail('No answers were recorded.')
    extra = '\n\n<interview_transcript>\n' + turns.map((t, i) => `Q${i + 1}: ${clip(t.q, 400)}\nA${i + 1}: ${clip(t.a, 3000) || '(no answer)'}`).join('\n\n') + '\n</interview_transcript>'
  }
  const job = `Job title: ${app.title}\nCompany: ${app.company}\nLocation: ${app.location || ''}\nContact: ${app.contact || ''}\n\nJob description:\n${app.job_description || '(not provided; infer only from the title)'}`
  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      output_config: {
        effort: ['resume', 'cover_letter', 'mock_feedback'].includes(body.task) ? 'medium' : 'low',
        ...(task.schema ? { format: { type: 'json_schema', schema: task.schema } } : {}),
      },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: task.system,
      messages: [{ role: 'user', content: `<candidate_documents>\n${docText || '(none uploaded)'}\n</candidate_documents>\n\n<job>\n${job}\n</job>${extra}` }],
    })
    const response = await stream.finalMessage()
    if (response.stop_reason === 'refusal') return fail('This request could not be completed. Try editing the job description.')
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
    return done(text)
  } catch (e) {
    console.error('Anthropic error', e?.status, e?.message)
    if (e instanceof Anthropic.RateLimitError) return fail('The AI service is busy. Try again in a minute.')
    return fail('The AI service had a problem. Try again shortly.')
  }
}
