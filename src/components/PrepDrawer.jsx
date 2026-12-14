import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { runAi } from '../lib/ai.js'
import { renderMarkdown, templateInterview, templateNetworking, templateOutreach } from '../lib/prep.js'
import { downloadIcs, eventsFromApps, googleLink } from '../lib/calendar.js'
import { useAuth } from '../lib/auth.jsx'
import { aiUsedToday, uploadDocument } from '../lib/db.js'
import { DAILY_AI_LIMIT } from '../config.js'

const TASK_INFO = {
  resume: { label: 'Tailor my résumé', blurb: 'An ATS-friendly résumé for this job, built only from your uploaded documents. Nothing is invented.', kind: 'resume', field: 'resume_doc_id', file: 'Resume' },
  cover_letter: { label: 'Write my cover letter', blurb: 'A short, human cover letter for this job, using only your real experience.', kind: 'cover_letter', field: 'cover_letter_doc_id', file: 'Cover-letter' },
  interview: { label: 'Prepare me', blurb: 'Likely questions for this job, with hints that point to your real experience.' },
  outreach: { label: 'Find who to contact', blurb: 'Connector works out which role most likely hires for this job, how to find that person, and drafts a short note and message for you to send yourself. Nothing is sent for you.' },
  networking: { label: 'Draft messages', blurb: 'Short LinkedIn messages to a recruiter or someone who works there. Uses only facts from your documents.' },
}

const TABS = [
  { id: 'tailor', label: 'Tailor', icon: 'sparkle' },
  { id: 'interview', label: 'Interview prep', icon: 'chat' },
  { id: 'networking', label: 'Networking', icon: 'heart' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'job', label: 'Job description', icon: 'file' },
]

function Generated({ task, app, onSave, onUsed }) {
  const { user, prefs, trial } = useAuth()
  const info = TASK_INFO[task]
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState('')

  async function generate() {
    setBusy(true)
    setNote('')
    setSaved('')
    try {
      const res = await runAi(task, app.id)
      if (res.notConfigured) {
        if (task === 'interview') setText(templateInterview(app, prefs.skills))
        else if (task === 'networking') setText(templateNetworking(app, user?.user_metadata?.full_name))
        else if (task === 'outreach') setText(templateOutreach(app, user?.user_metadata?.full_name))
        else setText('')
        setNote(task === 'resume' || task === 'cover_letter'
          ? 'AI tailoring isn’t switched on for this site yet. Once it is, your tailored version appears here.'
          : 'AI drafting isn’t switched on yet, so this is a starter template. Once it’s on, drafts will be built from your own documents and this job.')
      } else {
        setText(res.text)
        setNote('Built from your uploaded documents and this job. Read every line and make it sound like you before sending.')
        onUsed?.()
      }
    } catch (e) {
      setNote(e.message)
      onUsed?.()
    }
    setBusy(false)
  }

  async function saveToDocs() {
    try {
      const name = `${info.file}-${(app.company || 'job').replace(/\W+/g, '-')}.txt`
      const plain = text.split('## Notes for you')[0].replace(/^#+\s*/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').trim()
      const doc = await uploadDocument(user.id, new File([plain], name, { type: 'text/plain' }), info.kind)
      await onSave({ [info.field]: doc.id })
      setSaved(`Saved to My documents as ${name} and linked in your tracker.`)
    } catch (e) {
      setSaved(e.message)
    }
  }

  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    a.download = `${info.file || task}-${(app.company || 'job').replace(/\W+/g, '-')}.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="stack">
      <p className="muted small">{info.blurb}</p>
      <div className="row gap-sm">
        <button className="btn btn-primary" onClick={generate} disabled={busy || trial.expired}>
          <Icon name="sparkle" size={16} />{busy ? 'Working on it… (up to a minute)' : text ? 'Try again' : info.label}
        </button>
        {text && (
          <button className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
        )}
        {text && info.kind && <button className="btn btn-ghost" onClick={download}><Icon name="download" size={16} />Download</button>}
        {text && info.kind && <button className="btn btn-soft" onClick={saveToDocs}><Icon name="file" size={16} />Save to my documents</button>}
      </div>
      {note && <p className="notice small">{note}</p>}
      {saved && <p className="ok small">{saved}</p>}
      {text && <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />}
    </div>
  )
}

export default function PrepDrawer({ app, onClose, onSave }) {
  const { user } = useAuth()
  const [tab, setTab] = useState('tailor')
  const [tailorTask, setTailorTask] = useState('resume')
  const [used, setUsed] = useState(null)
  const refreshUsed = () => user && aiUsedToday(user.id).then(setUsed).catch(() => {})
  useEffect(() => { refreshUsed() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [desc, setDesc] = useState(app.job_description || '')
  const events = eventsFromApps([app])
  const interviewLocal = app.interview_at ? (() => { const d = new Date(app.interview_at); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) })() : ''

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Prepare for ${app.title}`}>
        <div className="drawer-head">
          <div>
            <h2>{app.title || 'Untitled job'}</h2>
            <p className="muted small">{app.company}</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="drawer-tabs">
          {TABS.map((t) => (
            <button key={t.id} className={`chip ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={14} />{t.label}
            </button>
          ))}
        </div>
        {used !== null && (
          <p className="muted small drawer-usage">{Math.max(0, DAILY_AI_LIMIT - used)} of {DAILY_AI_LIMIT} AI tailorings left today</p>
        )}
        <div className="drawer-body">
          {tab === 'tailor' && (
            <div className="stack">
              <div className="segmented" role="radiogroup" aria-label="What to tailor">
                <button className={tailorTask === 'resume' ? 'on' : ''} onClick={() => setTailorTask('resume')}>Résumé</button>
                <button className={tailorTask === 'cover_letter' ? 'on' : ''} onClick={() => setTailorTask('cover_letter')}>Cover letter</button>
              </div>
              {!desc && <p className="notice small">Tip: paste the job description in the “Job description” tab first for a much better result.</p>}
              <Generated key={tailorTask} task={tailorTask} app={{ ...app, job_description: desc }} onSave={onSave} onUsed={refreshUsed} />
            </div>
          )}
          {tab === 'interview' && (
            <Link to={`/app/interview?job=${app.id}`} className="btn btn-soft" style={{ alignSelf: 'flex-start' }}>
              <Icon name="mic" size={16} />Practice out loud with a mock interview
            </Link>
          )}
          {tab === 'interview' && <Generated key="i" task="interview" app={{ ...app, job_description: desc }} onUsed={refreshUsed} />}
          {tab === 'networking' && (
            <>
              <h3 className="drawer-sub">Reach the hiring manager</h3>
              <Generated key="o" task="outreach" app={{ ...app, job_description: desc }} onUsed={refreshUsed} />
              <h3 className="drawer-sub">More message drafts</h3>
              <Generated key="n" task="networking" app={app} onUsed={refreshUsed} />
            </>
          )}
          {tab === 'calendar' && (
            <div className="stack">
              <label className="field">
                <span>Interview date and time</span>
                <input type="datetime-local" className="text-input" defaultValue={interviewLocal}
                  onChange={(e) => onSave({ interview_at: e.target.value ? new Date(e.target.value).toISOString() : '' , status: e.target.value && ['Saved', 'Preparing', 'Applied'].includes(app.status) ? 'Interviewing' : app.status })} />
              </label>
              {events.length === 0 ? (
                <p className="muted small">Add an interview time here, or a deadline or follow-up date in the tracker, to put it in your calendar.</p>
              ) : (
                <ul className="event-list">
                  {events.map((e) => (
                    <li key={e.id}>
                      <span className="pill">{e.kind}</span>
                      <span>{e.start ? e.start.toLocaleString() : e.date}</span>
                      <a href={googleLink(e)} target="_blank" rel="noopener noreferrer" className="link">Add to Google Calendar</a>
                    </li>
                  ))}
                </ul>
              )}
              {events.length > 0 && (
                <button className="btn btn-ghost" onClick={() => downloadIcs(events, `${(app.company || 'job').replace(/\W+/g, '-')}.ics`)}>
                  <Icon name="download" size={16} />Download for Apple / Outlook (.ics)
                </button>
              )}
            </div>
          )}
          {tab === 'job' && (
            <div className="stack">
              <p className="muted small">Paste the full job description. Tailoring and interview prep use it.</p>
              <textarea className="text-input textarea" rows={14} value={desc} onChange={(e) => setDesc(e.target.value)} onBlur={() => onSave({ job_description: desc })} />
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
