import { useState } from 'react'
import Icon from './Icon.jsx'
import { money, postedLabel } from '../lib/jobFilters.js'

export default function JobCard({ job, tracked, onTrack }) {
  const [open, setOpen] = useState(false)
  const ins = job.insight || {}
  const visa = ins.visa
  const ghost = ins.ghost
  return (
    <article className="card job-card">
      <div className="job-head">
        <div className="company-logo" aria-hidden="true">{job.company.slice(0, 1)}</div>
        <div className="job-title-block">
          <h3>{job.title}</h3>
          <p className="muted">{job.company} · {job.industry}</p>
        </div>
        <span className={`match ${job.match >= 75 ? '' : job.match >= 50 ? 'match-mid' : 'match-low'}`}
          title={ins.personalized ? 'Based on your documents, skills and preferences' : 'Upload your résumé for a personal score'}>
          {job.match}% fit
        </span>
      </div>
      <ul className="job-meta">
        <li><Icon name="pin" size={15} />{job.location} · {job.workplace}</li>
        <li><Icon name="money" size={15} />{money(job.salaryMin)} – {money(job.salaryMax)}</li>
        <li><Icon name="clock" size={15} />{postedLabel(job.postedAt)}</li>
      </ul>

      <div className="tags">
        <span className="tag tag-accent">{job.level}</span>
        <span className="tag">{job.contract}</span>
        {visa && <span className={`tag ${visa.level === 'none' ? '' : 'tag-good'}`} title={job.workAuth}>
          {visa.level !== 'none' && <Icon name="check" size={12} />} {visa.label}
        </span>}
        {job.sentinel && job.sentinel.scamRisk !== 'low' && <span className="tag tag-warn" title={job.sentinel.scamReasons.join(' · ')}><Icon name="alert" size={12} /> Possible scam</span>}
        {job.foundAt && Date.now() - new Date(job.foundAt).getTime() < 86400000 && <span className="tag tag-accent">New from Scout</span>}
        {ghost?.risk === 'high' && <span className="tag tag-warn" title={ghost.reasons.join(' · ')}><Icon name="alert" size={12} /> Possible ghost job</span>}
      </div>

      {ins.personalized && ins.missing?.length > 0 && (
        <p className="small"><span className="muted">Skills to highlight or build:</span> {ins.missing.join(', ')}</p>
      )}
      {ins.personalized && ins.missing?.length === 0 && <p className="small ok">✓ You match every listed skill</p>}

      {open && (
        <div className="job-details stack-sm">
          <p className="small">{job.description}</p>
          {ins.salary && (
            <p className="small"><Icon name="chart" size={14} /> <strong>Salary insight:</strong> {ins.salary.text} (typical ~{money(ins.salary.median)} across {ins.salary.count} similar listings). {ins.salary.tip}</p>
          )}
          {ghost?.reasons.length > 0 && (
            <p className="small warn-text"><Icon name="alert" size={14} /> <strong>Heads-up:</strong> {ghost.reasons.join(' · ')}. Check the company’s own careers page before spending time on it.</p>
          )}
          <div className="tags">{job.tags.map((t) => <span key={t} className={`tag ${ins.have?.includes(t) ? 'tag-good' : ''}`}>{t}</span>)}</div>
        </div>
      )}

      <div className="job-actions">
        <button className={`btn ${tracked ? 'btn-soft' : 'btn-primary'}`} onClick={() => onTrack?.(job)} disabled={tracked}>
          <Icon name={tracked ? 'check' : 'plus'} size={16} />{tracked ? 'In tracker' : 'Add to tracker'}
        </button>
        <button className="btn btn-ghost" onClick={() => setOpen(!open)}>{open ? 'Less' : 'Details'}</button>
        <a className="icon-btn" href={job.url} target="_blank" rel="noopener noreferrer" title="View posting" aria-label="View posting">
          <Icon name="external" size={17} />
        </a>
      </div>
    </article>
  )
}
