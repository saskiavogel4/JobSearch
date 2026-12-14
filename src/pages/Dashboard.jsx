import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import JobCard from '../components/JobCard.jsx'
import { useAuth, firstName } from '../lib/auth.jsx'
import { useJobs, useSavedJobs } from '../lib/useJobs.js'

const encouragements = [
  'Every application teaches you something. You are further along than last week.',
  'Ghosting says more about their process than about you.',
  'Five thoughtful applications beat fifty rushed ones.',
  'Rest is part of the search. Take the evening off if you need it.',
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { user, getPrefs } = useAuth()
  const jobs = useJobs()
  const [saved, toggleSave] = useSavedJobs()
  const prefs = getPrefs()
  const hasPrefs = Boolean(prefs.roles || prefs.location)
  const tip = encouragements[new Date().getDate() % encouragements.length]

  const steps = [
    { done: true, label: 'Create your account', to: null },
    { done: hasPrefs, label: 'Tell us what you are looking for', to: '/app/settings#preferences' },
    { done: false, label: 'Upload your résumé', to: '/app/documents' },
    { done: saved.length > 0, label: 'Save your first job', to: '/app/jobs' },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>{greeting()}, {firstName(user)}.</h1>
        <p className="muted">Here’s your search at a glance.</p>
      </section>

      <section className="grid-3">
        <div className="card stat"><span className="muted">New matches today</span><strong>{jobs.length}</strong></div>
        <div className="card stat"><span className="muted">Saved jobs</span><strong>{saved.length}</strong></div>
        <div className="card stat"><span className="muted">Applications this week</span><strong>0</strong></div>
      </section>

      <section className="grid-2">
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
        <div className="card card-accent">
          <Icon name="heart" size={20} />
          <h2>A note for today</h2>
          <p>{tip}</p>
        </div>
      </section>

      <section className="stack">
        <div className="row between">
          <h2>Top matches for you</h2>
          <Link to="/app/jobs" className="link">See all</Link>
        </div>
        {!hasPrefs && (
          <div className="notice">
            These are sample jobs. <Link to="/app/settings#preferences">Set your preferences</Link> so we can find real matches once job search is connected.
          </div>
        )}
        <div className="grid-jobs">
          {jobs.slice(0, 3).map((j) => (
            <JobCard key={j.id} job={j} saved={saved.includes(j.id)} onToggleSave={toggleSave} />
          ))}
        </div>
      </section>
    </div>
  )
}
