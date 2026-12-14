import { useState } from 'react'
import Icon from './Icon.jsx'
import { runAi } from '../lib/ai.js'
import { renderMarkdown, templateInterview, templateNetworking } from '../lib/prep.js'
import { downloadIcs, eventsFromApps, googleLink } from '../lib/calendar.js'
import { useAuth } from '../lib/auth.jsx'

const TABS = [
  { id: 'interview', label: 'Interview prep', icon: 'chat' },
  { id: 'networking', label: 'Networking', icon: 'heart' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'job', label: 'Job description', icon: 'file' },
]

function Generated({ task, app }) {
  const { user, prefs } = useAuth()
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function generate() {
    setBusy(true)
    setNote('')
    try {
      const res = await runAi(task, app.id)
      if (res.notConfigured) {
        setText(task === 'interview' ? templateInterview(app, prefs.skills) : templateNetworking(app, user?.user_metadata?.full_name))
        setNote('AI drafting isn’t switched on yet, so this is a starter template. Once it’s on, drafts will be built from your own documents and this job.')
      } else {
        setText(res.text)
        setNote('Drafted from your uploaded documents and this job. Check every line and make it sound like you before using it.')
      }
    } catch (e) {
      setNote(e.message)
    }
    setBusy(false)
  }

  return (
    <div className="stack">
      <p className="muted small">
        {task === 'interview'
          ? 'Likely questions for this job, with hints that point to your real experience.'
          : 'Short LinkedIn messages to a recruiter or someone who works there. Uses only facts from your documents.'}
      </p>
      <div className="row gap-sm">
        <button className="btn btn-primary" onClick={generate} disabled={busy}>
          <Icon name="sparkle" size={16} />{busy ? 'Drafting…' : text ? 'Draft again' : task === 'interview' ? 'Prepare me' : 'Draft messages'}
        </button>
        {text && (
          <button className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            {copied ? 'Copied ✓' : 'Copy all'}
          </button>
        )}
      </div>
      {note && <p className="notice small">{note}</p>}
      {text && <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />}
    </div>
  )
}

export default function PrepDrawer({ app, onClose, onSave }) {
  const [tab, setTab] = useState('interview')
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
        <div className="drawer-body">
          {tab === 'interview' && <Generated key="i" task="interview" app={{ ...app, job_description: desc }} />}
          {tab === 'networking' && <Generated key="n" task="networking" app={app} />}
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
              <p className="muted small">Paste the full job description. Interview prep uses it to tailor questions.</p>
              <textarea className="text-input textarea" rows={14} value={desc} onChange={(e) => setDesc(e.target.value)} onBlur={() => onSave({ job_description: desc })} />
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
