import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useApplications } from '../lib/useApplications.js'
import { sampleJobs } from '../lib/sampleJobs.js'
import { INDUSTRIES } from '../lib/jobFilters.js'
import { aiStatus, runAi } from '../lib/ai.js'
import { bankQuestions } from '../lib/mockBank.js'
import { deliveryStats, listen, loadVoices, speakNatural, speechSupport, stopSpeaking } from '../lib/speech.js'
import { availableInterviewers, between } from '../lib/interviewers.js'
import { DAILY_AI_LIMIT } from '../config.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* ---------------- Setup ---------------- */
function Setup({ onStart }) {
  const { prefs } = useAuth()
  const { apps } = useApplications()
  const support = speechSupport()
  const [interviewers, setInterviewers] = useState([])
  const [ivId, setIvId] = useState('')
  const [params] = useSearchParams()
  const [jobId, setJobId] = useState(params.get('job') || '')
  const [role, setRole] = useState(prefs.roles?.split(',')[0]?.trim() || '')
  const [industry, setIndustry] = useState(prefs.industries?.[0] || '')
  const [count, setCount] = useState(6)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!support.speak) return
    loadVoices().then((v) => {
      const list = availableInterviewers(v)
      setInterviewers(list)
      setIvId(list[0]?.id || '')
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const app = apps.find((a) => a.id === jobId)
  useEffect(() => {
    if (!app) return
    const ind = sampleJobs.find((j) => j.id === app.job_ref)?.industry
    if (ind) setIndustry(ind)
  }, [jobId, apps.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const iv = interviewers.find((x) => x.id === ivId) || interviewers[0]
  const say = (text, who = iv) => who && speakNatural(text, who.voice, { rate: who.rate, pitch: who.pitch })

  async function start() {
    setError('')
    if (!iv) return setError('No English voice is available in this browser.')
    if (!app && !role.trim()) return setError('Pick a job from your tracker, or type the role you’re practicing for.')
    setBusy(true)
    try {
      // Ask for the microphone up front so the interview doesn't stall later.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((t) => t.stop())
    } catch {
      setBusy(false)
      return setError('Please allow microphone access so you can answer out loud.')
    }
    const info = { appId: app?.id || null, title: app?.title || role.trim(), company: app?.company || '', industry }
    let questions = null
    try {
      const res = await runAi('mock_questions', info.appId, { role: info.title, industry, count, style: iv ? `${iv.style}${iv.lang === 'en-GB' ? ', British English' : ''}` : '' })
      if (!res.notConfigured) questions = JSON.parse(res.text).questions?.filter(Boolean).slice(0, count)
    } catch (e) {
      console.warn('AI questions unavailable, using built-in questions', e)
    }
    if (!questions?.length) questions = bankQuestions(info, count)
    setBusy(false)
    onStart({ info, questions, iv })
  }

  if (!support.speak || !support.listen) {
    return (
      <div className="card empty">
        <Icon name="alert" size={28} />
        <h2>This browser can’t do voice interviews yet</h2>
        <p className="muted">Please open Stride in <strong>Chrome</strong>, <strong>Edge</strong> or <strong>Safari</strong> to practice out loud.</p>
      </div>
    )
  }

  return (
    <div className="mock-setup">
      <section className="card stack">
        <h2>1. What are you practicing for?</h2>
        <label className="field">
          <span>A job from your tracker</span>
          <select value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">— A general interview for a role —</option>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.title || 'Untitled'}{a.company ? ` · ${a.company}` : ''}</option>)}
          </select>
        </label>
        {!app && (
          <label className="field">
            <span>Role</span>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Junior data analyst" />
          </label>
        )}
        <label className="field">
          <span>Industry</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
            <option value="">Any / not sure</option>
            {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>
        <div className="field">
          <span>Number of questions</span>
          <div className="segmented" role="radiogroup" aria-label="Number of questions">
            {[4, 6, 8].map((n) => (
              <button key={n} type="button" className={count === n ? 'on' : ''} onClick={() => setCount(n)}>
                {n} · ~{n * 2} min
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card stack">
        <h2>2. Choose your interviewer</h2>
        <div className="iv-list" role="radiogroup" aria-label="Interviewer">
          {interviewers.map((x) => (
            <label key={x.id} className={`iv-option ${ivId === x.id ? 'on' : ''}`}>
              <input type="radio" name="iv" value={x.id} checked={ivId === x.id} onChange={() => setIvId(x.id)} />
              <span className="iv-avatar" aria-hidden="true">{x.name[0]}</span>
              <span className="iv-text"><strong>{x.name}</strong><span className="muted small">{x.style}</span></span>
              <button type="button" className="btn btn-ghost small" onClick={(e) => { e.preventDefault(); setIvId(x.id); say(x.sample, x) }} aria-label={`Hear ${x.name}`}>
                <Icon name="chat" size={14} />Listen
              </button>
            </label>
          ))}
        </div>
        <ul className="plain-list small muted">
          <li>Find a quiet spot and use headphones if you can.</li>
          <li>{iv?.name || 'Your interviewer'} asks each question out loud. Answer out loud, then press <strong>I’m done answering</strong> (or the space bar).</li>
          <li>You’ll get feedback at the end{` (uses 1 of your ${DAILY_AI_LIMIT} daily AI tailorings when AI is on)`}.</li>
        </ul>
        {error && <p className="error">{error}</p>}
        <div>
          <button className="btn btn-primary btn-lg" onClick={start} disabled={busy}>
            <Icon name="sparkle" size={18} />{busy ? 'Preparing your questions…' : 'Start mock interview'}
          </button>
        </div>
        <p className="muted small"><Icon name="lock" size={13} /> Your browser turns your speech into text (in Chrome, using Google’s speech service). Stride doesn’t record audio; only the text of your answers is used for feedback.</p>
      </section>
    </div>
  )
}

/* ---------------- Live interview ---------------- */
function Live({ session, onFinish, onQuit }) {
  const { questions, iv } = session
  const say = (text) => speakNatural(text, iv.voice, { rate: iv.rate, pitch: iv.pitch })
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState('intro') // intro | speaking | listening | between | ending
  const [live, setLive] = useState('')
  const [showCaptions, setShowCaptions] = useState(false)
  const [micError, setMicError] = useState('')
  const answers = useRef([])
  const ctl = useRef(null)
  const startedAt = useRef(0)
  const cancelled = useRef(false)

  async function ask(i) {
    setIndex(i)
    setLive('')
    setPhase('speaking')
    await say(questions[i])
    if (cancelled.current) return
    setPhase('listening')
    startedAt.current = Date.now()
    ctl.current = listen((text, err) => {
      if (err) setMicError(err)
      else setLive(text)
    })
  }

  useEffect(() => {
    cancelled.current = false
    ;(async () => {
      setPhase('intro')
      await say(iv.intro(questions.length, session.info.title))
      await sleep(400)
      if (!cancelled.current) ask(0)
    })()
    return () => { cancelled.current = true; stopSpeaking(); ctl.current?.stop() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function doneAnswering() {
    if (phase !== 'listening') return
    setPhase('between')
    const text = (await ctl.current.stop()) || live
    answers.current[index] = { q: questions[index], a: text, seconds: Math.round((Date.now() - startedAt.current) / 1000) }
    if (cancelled.current) return
    if (index + 1 < questions.length) {
      await sleep(350)
      await say(between(iv, (text || '').split(/\s+/).filter(Boolean).length, index, questions.length))
      await sleep(300)
      if (!cancelled.current) ask(index + 1)
    } else {
      setPhase('ending')
      await sleep(350)
      await say(iv.closing)
      onFinish(answers.current.filter(Boolean))
    }
  }

  async function repeat() {
    if (phase !== 'listening') return
    await ctl.current?.stop()
    ask(index)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); doneAnswering() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const status = {
    intro: `${iv.name} is introducing the interview…`,
    speaking: `${iv.name} is asking…`,
    listening: 'Your turn. Answer out loud.',
    between: '…',
    ending: 'Wrapping up…',
  }[phase]

  return (
    <div className="mock-live">
      <div className="mock-progress">
        {questions.map((_, i) => <span key={i} className={i < index || phase === 'ending' ? 'done' : i === index ? 'now' : ''} />)}
      </div>
      <p className="muted small">Question {Math.min(index + 1, questions.length)} of {questions.length}</p>

      <div className={`orb orb-${phase}`} aria-hidden="true">
        <span className="ring r1" /><span className="ring r2" /><span className="ring r3" />
        <span className="orb-core"><Icon name={phase === 'listening' ? 'mic' : 'chat'} size={34} /></span>
      </div>
      <h2 className="mock-status" aria-live="polite">{status}</h2>

      {showCaptions && phase !== 'intro' && <p className="mock-caption">“{questions[index]}”</p>}
      {showCaptions && phase === 'listening' && <p className="mock-live-text">{live || '…'}</p>}
      {micError && <p className="error">{micError}</p>}

      <div className="row gap-sm center wrap">
        <button className="btn btn-primary btn-lg" onClick={doneAnswering} disabled={phase !== 'listening'}>
          <Icon name="check" size={18} />I’m done answering
        </button>
        <button className="btn btn-ghost" onClick={repeat} disabled={phase !== 'listening'}>Repeat question</button>
      </div>
      <div className="row gap-sm center wrap small">
        <button className="link-btn" onClick={() => setShowCaptions(!showCaptions)}>{showCaptions ? 'Hide captions' : 'Show captions'}</button>
        <span className="muted">·</span>
        <button className="link-btn" onClick={() => { cancelled.current = true; stopSpeaking(); ctl.current?.stop(); onQuit() }}>End interview</button>
      </div>
    </div>
  )
}

/* ---------------- Feedback ---------------- */
function localFeedback(answers) {
  const per = answers.map((x) => {
    const words = (x.a || '').split(/\s+/).filter(Boolean).length
    const hasResult = /\b(result|so that|which led|increased|decreased|improved|saved|learned)\b/i.test(x.a || '')
    const hasNumber = /\d/.test(x.a || '')
    return {
      question: x.q,
      went_well: !words ? 'No answer was picked up for this one.' : words > 60 ? 'You gave a full answer with real detail.' : 'You answered directly and stayed on topic.',
      to_improve: !words ? 'Try again and speak a little closer to the microphone.'
        : words < 40 ? 'Add more detail: what was the situation, what did you do, and what happened?'
        : !hasResult ? 'Finish with the result: what changed because of what you did?'
        : !hasNumber ? 'If you can, add a number (people, %, time saved) to make it concrete.'
        : 'Nice structure. Practice saying it a bit more concisely.',
      stronger_answer_idea: 'Use STAR: one sentence of Situation, one of Task, two or three of Action, and a clear Result.',
    }
  })
  const answered = answers.filter((x) => (x.a || '').trim()).length
  return {
    score: Math.max(3, Math.min(8, Math.round((answered / Math.max(1, answers.length)) * 7))),
    summary: 'Good work getting through a full practice interview out loud. That is the hardest part. Below are quick, automatic tips; turn on AI feedback for detailed coaching on each answer.',
    strengths: ['You practiced speaking your answers out loud', answered === answers.length ? 'You answered every question' : 'You kept going through the interview'],
    improvements: ['Structure each story with Situation, Task, Action, Result', 'End answers with the result or what you learned'],
    answers: per,
    automatic: true,
  }
}

function Results({ session, answers, onAgain }) {
  const { demo } = useAuth()
  const [fb, setFb] = useState(null)
  const [error, setError] = useState('')
  const stats = deliveryStats(answers)
  const { iv } = session

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const st = await aiStatus()
        if (!st.configured) { if (alive) setFb(localFeedback(answers)); return }
        const res = await runAi('mock_feedback', session.info.appId, {
          role: session.info.title, industry: session.info.industry,
          transcript: answers.map(({ q, a }) => ({ q, a })),
        })
        if (alive) setFb(res.notConfigured ? localFeedback(answers) : JSON.parse(res.text))
      } catch (e) {
        if (alive) { setError(e.message); setFb(localFeedback(answers)) }
      }
    })()
    return () => { alive = false; stopSpeaking() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!fb) {
    return (
      <div className="mock-live">
        <div className="orb orb-speaking" aria-hidden="true"><span className="ring r1" /><span className="ring r2" /><span className="orb-core"><Icon name="sparkle" size={34} /></span></div>
        <h2 className="mock-status">{iv.name} is reviewing your answers…</h2>
        <p className="muted">This usually takes under a minute.</p>
      </div>
    )
  }

  const score = Math.max(1, Math.min(10, fb.score || 0))
  return (
    <div className="stack-lg">
      <section className="card mock-score">
        <div className="score-ring" style={{ '--p': score * 10 }}><span>{score}<small>/10</small></span></div>
        <div className="stack-sm mock-score-text">
          <h2>Interview readiness</h2>
          <p>{fb.summary}</p>
          <div className="row gap-sm wrap">
            <button className="btn btn-ghost small" onClick={() => speakNatural(fb.summary, iv.voice, { rate: iv.rate, pitch: iv.pitch })}><Icon name="chat" size={14} />Hear {iv.name}’s summary</button>
            {fb.automatic && <span className="pill pill-warn">Automatic tips</span>}
          </div>
        </div>
      </section>
      {error && <p className="notice small">{error} Showing automatic tips instead.</p>}

      <section className="grid-3">
        <div className="card stat"><span className="muted">Speaking pace</span><strong>{stats.wpm ? <>{stats.wpm}<small className="muted small"> wpm</small></> : '—'}</strong><span className="muted small">{stats.paceNote}</span></div>
        <div className="card stat"><span className="muted">Filler words</span><strong>{stats.fillers}</strong><span className="muted small">{stats.topFillers.length ? `Most used: ${stats.topFillers.join(', ')}` : 'Nice and clean!'}</span></div>
        <div className="card stat"><span className="muted">Average answer</span><strong>{stats.avgSeconds}<small className="muted small"> sec</small></strong><span className="muted small">60–120 seconds is a good target.</span></div>
      </section>

      <section className="grid-2">
        <div className="card stack-sm">
          <h2 className="row gap-xs"><Icon name="check" size={18} /> What went well</h2>
          <ul className="plain-list">{fb.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
        <div className="card stack-sm">
          <h2 className="row gap-xs"><Icon name="sparkle" size={18} /> Focus on next</h2>
          <ul className="plain-list">{fb.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      </section>

      <section className="stack">
        <h2>Question by question</h2>
        {fb.answers.map((a, i) => (
          <details key={i} className="card mock-answer" open={i === 0}>
            <summary><strong>Q{i + 1}.</strong> {a.question}</summary>
            <div className="stack-sm">
              <p className="muted small"><strong>You said:</strong> {answers[i]?.a || '(no answer picked up)'}</p>
              <p><strong>Went well:</strong> {a.went_well}</p>
              <p><strong>To improve:</strong> {a.to_improve}</p>
              <p><strong>A stronger answer could:</strong> {a.stronger_answer_idea}</p>
            </div>
          </details>
        ))}
      </section>

      <div className="row gap-sm">
        <button className="btn btn-primary" onClick={onAgain}><Icon name="sparkle" size={16} />Practice again</button>
        <Link to="/app/tracker" className="btn btn-ghost">Back to tracker</Link>
      </div>
      {demo && <p className="muted small">Demo mode shows automatic tips. Real accounts get AI coaching when it’s switched on.</p>}
    </div>
  )
}

/* ---------------- Page ---------------- */
export default function MockInterview() {
  const [session, setSession] = useState(null)
  const [answers, setAnswers] = useState(null)

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Mock interview</h1>
        <p className="muted">A friendly, spoken practice interview tailored to the job, with feedback at the end.</p>
      </section>
      {!session && <Setup onStart={setSession} />}
      {session && !answers && <Live session={session} onFinish={setAnswers} onQuit={() => setSession(null)} />}
      {session && answers && <Results session={session} answers={answers} onAgain={() => { setAnswers(null); setSession(null) }} />}
    </div>
  )
}
