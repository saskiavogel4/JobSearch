import Icon from './Icon.jsx'
import { money, postedLabel } from '../lib/jobFilters.js'

export default function JobCard({ job, tracked, onTrack }) {
  const intl = job.workAuth !== 'US work authorization required'
  return (
    <article className="card job-card">
      <div className="job-head">
        <div className="company-logo" aria-hidden="true">{job.company.slice(0, 1)}</div>
        <div className="job-title-block">
          <h3>{job.title}</h3>
          <p className="muted">{job.company} · {job.industry}</p>
        </div>
        <span className="match" title="How well this fits your preferences">{job.match}% fit</span>
      </div>
      <ul className="job-meta">
        <li><Icon name="pin" size={15} />{job.location} · {job.workplace}</li>
        <li><Icon name="money" size={15} />{money(job.salaryMin)} – {money(job.salaryMax)}</li>
        <li><Icon name="clock" size={15} />{postedLabel(job.postedAt)}</li>
      </ul>
      <div className="tags">
        <span className="tag tag-accent">{job.level}</span>
        <span className="tag">{job.contract}</span>
        <span className={`tag ${intl ? 'tag-good' : ''}`} title="Work authorization">{job.workAuth}</span>
        {job.tags.map((t) => <span key={t} className="tag">{t}</span>)}
      </div>
      <div className="job-actions">
        <button className={`btn ${tracked ? 'btn-soft' : 'btn-primary'}`} onClick={() => onTrack?.(job)} disabled={tracked}>
          <Icon name={tracked ? 'check' : 'plus'} size={16} />{tracked ? 'In your tracker' : 'Add to tracker'}
        </button>
        <a className="btn btn-ghost" href={job.url} target="_blank" rel="noopener noreferrer">
          <Icon name="external" size={16} />View posting
        </a>
      </div>
    </article>
  )
}
