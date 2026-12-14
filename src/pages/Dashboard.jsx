import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import JobCard from '../components/JobCard.jsx'
import Updates from '../components/Updates.jsx'
import { useAuth, firstName } from '../lib/auth.jsx'
import { useTheme } from '../lib/theme.jsx'
import { useEnrichedJobs } from '../lib/useEnrichedJobs.js'
import { useApplications } from '../lib/useApplications.js'
import { listDocuments } from '../lib/db.js'
import { applyFilters, defaultFilters } from '../lib/jobFilters.js'

const encouragements = [
  'Every application teaches you something. You are further along than last week.',
  'Ghosting says more about their process than about you.',
  'Five thoughtful applications beat fifty rushed ones.',
  'Rest is part of the search. Take the evening off if you need it.',
  'A hard market is not a verdict on you.',
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}
const today = () => new Date().toISOString().slice(0, 10)

export default function Dashboard() {
  const { user, prefs } = useAuth()
  const { theme } = useTheme()
  const jobs = useEnrichedJobs()
  const { apps, addJob } = useApplications()
  const [docCount, setDocCount] = useState(0)
  useEffect(() => { listDocuments().then((d) => setDocCount(d.length)).catch(() => {}) }, [])

  const show = (id) => theme.widgets.includes(id)
  const hasPrefs = Boolean(prefs.roles || prefs.location)
  const tip = encouragements[new Date().getDate() % encouragements.length]
  const matches = applyFilters(jobs, { ...defaultFilters(prefs), ...(prefs.savedFilters || {}), q: '' })
  const tracked = new Set(apps.map((a) => a.job_ref))
  const count = (s) => apps.filter((a) => a.status === s).length
  const due = apps.filter((a) => a.follow_up && a.follow_up <= today() && ['Applied', 'Interviewing'].includes(a.status))

  const steps = [
    { done: true, label: 'Create your account' },
    { done: hasPrefs, label: 'Tell us what you are looking for', to: '/app/account#preferences' },
    { done: docCount > 0, label: 'Upload your résumé', to: '/app/documents' },
    { done: apps.length > 0, label: 'Add your first job to the tracker', to: '/app/jobs' },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>{greeting()}, {firstName(user)}.</h1>
        <p className="muted">Here’s your search at a glance.</p>
      </section>

      <Updates />

      {show('stats') && (
        <section className="grid-4">
          <Link to="/app/jobs" className="card stat"><span className="muted">Matches for you</span><strong>{matches.length}</strong></Link>
          <Link to="/app/tracker" className="card stat"><span className="muted">In your tracker</span><strong>{apps.length}</strong></Link>
          <Link to="/app/tracker" className="card stat"><span className="muted">Applied</span><strong>{count('Applied') + count('Interviewing') + count('Offer')}</strong></Link>
          <Link to="/app/tracker" className="card stat"><span className="muted">Interviews</span><strong>{count('Interviewing')}</strong></Link>
        </section>
      )}

      {show('followups') && due.length > 0 && (
        <section className="card stack-sm">
          <h2 className="row gap-xs"><Icon name="bell" size={18} /> Follow-ups due</h2>
          <ul className="plain-list">
            {due.map((a) => <li key={a.id}><strong>{a.title || 'Untitled'}</strong> at {a.company || '—'} · follow up since {a.follow_up}</li>)}
          </ul>
          <Link to="/app/tracker" className="link">Open tracker</Link>
        </section>
      )}

      {(show('start') || show('note')) && (
        <section className="grid-2">
          {show('start') && (
            <div className="card">
              <div className="row between">
                <h2>Getting started</h2>
                <span className="muted">{doneCount} of {steps.length}</span>
              </div>
              <div className="progress"><span style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
              <ul className="checklist">
                {steps.map((s) => (
                  <li key={s.label} className={s.done ? 'done' : ''}>
                    <span className="check-dot">{s.done && <Icon name="check" size={13} />}</span>
                    {s.to && !s.done ? <Link to={s.to}>{s.label}</Link> : <span>{s.label}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {show('note') && (
            <div className="card card-accent">
              <Icon name="heart" size={20} />
              <h2>A note for today</h2>
              <p>{tip}</p>
            </div>
          )}
        </section>
      )}

      {show('matches') && (
        <section className="stack">
          <div className="row between">
            <h2>Top matches for you</h2>
            <Link to="/app/jobs" className="link">See all</Link>
          </div>
          {!jobs.some((j) => j.source && j.source !== 'Sample') && (
            <div className="notice">
              These are sample jobs. {hasPrefs ? 'Real matches appear after your first search.' : <><Link to="/app/account#preferences">Set your preferences</Link> so we can search for real matches.</>}
            </div>
          )}
          <div className="grid-jobs">
            {matches.slice(0, 3).map((j) => <JobCard key={j.id} job={j} tracked={tracked.has(j.id)} onTrack={addJob} />)}
          </div>
        </section>
      )}
    </div>
  )
}
