import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import JobCard from '../components/JobCard.jsx'
import { useJobs, useSavedJobs } from '../lib/useJobs.js'

const WORKPLACES = ['Remote', 'Hybrid', 'On-site']

export default function Jobs() {
  const jobs = useJobs()
  const [saved, toggleSave] = useSavedJobs()
  const [q, setQ] = useState('')
  const [where, setWhere] = useState([])
  const [onlySaved, setOnlySaved] = useState(false)

  const list = useMemo(() => {
    const s = q.toLowerCase()
    return jobs.filter((j) =>
      (!s || `${j.title} ${j.company} ${j.location} ${j.tags.join(' ')}`.toLowerCase().includes(s)) &&
      (where.length === 0 || where.includes(j.workplace)) &&
      (!onlySaved || saved.includes(j.id)),
    )
  }, [jobs, q, where, onlySaved, saved])

  const toggleWhere = (w) => setWhere((x) => (x.includes(w) ? x.filter((y) => y !== w) : [...x, w]))

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Jobs for you</h1>
        <p className="muted">Entry-level roles ranked by how well they fit your preferences.</p>
      </section>

      <div className="card toolbar">
        <label className="search">
          <Icon name="search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, company, skill or city" />
        </label>
        <div className="chips">
          {WORKPLACES.map((w) => (
            <button key={w} className={`chip ${where.includes(w) ? 'on' : ''}`} onClick={() => toggleWhere(w)}>{w}</button>
          ))}
          <button className={`chip ${onlySaved ? 'on' : ''}`} onClick={() => setOnlySaved(!onlySaved)}>
            <Icon name="bookmark" size={14} /> Saved
          </button>
        </div>
      </div>

      <p className="muted small">{list.length} {list.length === 1 ? 'job' : 'jobs'} · sample data until job search is connected</p>
      <div className="grid-jobs">
        {list.map((j) => <JobCard key={j.id} job={j} saved={saved.includes(j.id)} onToggleSave={toggleSave} />)}
      </div>
      {list.length === 0 && (
        <div className="empty card">
          <Icon name="search" size={28} />
          <h3>No jobs match those filters</h3>
          <p className="muted">Try removing a filter or searching for something broader.</p>
        </div>
      )}
    </div>
  )
}
