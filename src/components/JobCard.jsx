import Icon from './Icon.jsx'

export default function JobCard({ job, saved, onToggleSave }) {
  return (
    <article className="card job-card">
      <div className="job-head">
        <div className="company-logo" aria-hidden="true">{job.company.slice(0, 1)}</div>
        <div className="job-title-block">
          <h3>{job.title}</h3>
          <p className="muted">{job.company}</p>
        </div>
        <span className="match" title="How well this fits your preferences">{job.match}% fit</span>
      </div>
      <ul className="job-meta">
        <li><Icon name="pin" size={15} />{job.location} · {job.workplace}</li>
        <li><Icon name="money" size={15} />{job.salary}</li>
        <li><Icon name="clock" size={15} />{job.posted}</li>
      </ul>
      <div className="tags">
        <span className="tag tag-accent">{job.level}</span>
        {job.tags.map((t) => <span key={t} className="tag">{t}</span>)}
      </div>
      <div className="job-actions">
        <button className="btn btn-ghost" onClick={() => onToggleSave?.(job.id)}>
          <Icon name="bookmark" size={16} />{saved ? 'Saved' : 'Save'}
        </button>
        <button className="btn btn-soft" disabled title="Coming soon">
          <Icon name="sparkle" size={16} />Tailor my résumé
        </button>
      </div>
    </article>
  )
}
