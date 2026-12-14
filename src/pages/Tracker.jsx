import { Link } from 'react-router-dom'
import { useJobs, useSavedJobs } from '../lib/useJobs.js'

const columns = ['Saved', 'Applied', 'Interviewing', 'Offer']

export default function Tracker() {
  const jobs = useJobs()
  const [saved] = useSavedJobs()
  const savedJobs = jobs.filter((j) => saved.includes(j.id))

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Applications</h1>
        <p className="muted">See where every application stands. Follow-up reminders are coming soon.</p>
      </section>
      <div className="board">
        {columns.map((c) => {
          const items = c === 'Saved' ? savedJobs : []
          return (
            <div key={c} className="column">
              <div className="column-head"><span>{c}</span><span className="count">{items.length}</span></div>
              {items.map((j) => (
                <div key={j.id} className="card mini">
                  <strong>{j.title}</strong>
                  <span className="muted">{j.company}</span>
                </div>
              ))}
              {items.length === 0 && (
                <p className="muted small column-empty">
                  {c === 'Saved' ? <>Nothing saved yet. <Link to="/app/jobs">Browse jobs</Link></> : 'Nothing here yet.'}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
