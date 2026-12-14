import { useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { useApplications } from '../lib/useApplications.js'
import { STATUSES, listDocuments, openDocument } from '../lib/db.js'
import PrepDrawer from '../components/PrepDrawer.jsx'
import { downloadIcs, eventsFromApps } from '../lib/calendar.js'

const today = () => new Date().toISOString().slice(0, 10)

// Spreadsheet columns, in the order of an application: the job, getting ready,
// applying and after, then your notes. Change order or labels here.
const COLUMNS = [
  // The job
  { key: 'company', label: 'Company', width: 170, group: 'The job' },
  { key: 'title', label: 'Job title', width: 210, group: 'The job' },
  { key: 'status', label: 'Status', type: 'status', width: 140, group: 'The job' },
  { key: 'job_url', label: 'Application link', type: 'url', width: 200, group: 'The job' },
  { key: 'location', label: 'Location', width: 170, group: 'The job' },
  { key: 'contract', label: 'Contract', width: 120, group: 'The job' },
  { key: 'salary', label: 'Salary', width: 120, group: 'The job' },
  // Getting ready
  { key: 'date_added', label: 'Date added', type: 'date', width: 140, group: 'Getting ready' },
  { key: 'deadline', label: 'Deadline', type: 'date', width: 140, group: 'Getting ready' },
  { key: 'resume_doc_id', label: 'Tailored résumé', type: 'doc', kinds: ['resume', 'cv'], width: 200, group: 'Getting ready' },
  { key: 'cover_letter_doc_id', label: 'Cover letter', type: 'doc', kinds: ['cover_letter'], width: 200, group: 'Getting ready' },
  // Applying and after
  { key: 'date_applied', label: 'Date applied', type: 'date', width: 140, group: 'Applying & after' },
  { key: 'follow_up', label: 'Follow up on', type: 'date', width: 140, group: 'Applying & after' },
  { key: 'interview_at', label: 'Interview', type: 'datetime', width: 190, group: 'Applying & after' },
  { key: 'contact', label: 'Contact person', width: 170, group: 'Applying & after' },
  // Notes
  { key: 'notes', label: 'Notes', width: 260, group: 'Notes' },
]

const GROUPS = COLUMNS.reduce((acc, c) => {
  const last = acc[acc.length - 1]
  if (last && last.name === c.group) last.span++
  else acc.push({ name: c.group, span: 1 })
  return acc
}, [])

function addDays(iso, n) {
  const d = new Date(iso)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

function Cell({ col, row, docs, onSave, onLocal, onOpenDoc }) {
  const v = row[col.key] ?? ''
  const common = { 'aria-label': `${col.label} for ${row.title || 'row'}` }
  if (col.type === 'status') {
    return (
      <select {...common} className={`status-select status-${String(v).toLowerCase()}`} value={v}
        onChange={(e) => {
          const patch = { status: e.target.value }
          if (e.target.value === 'Applied' && !row.date_applied) {
            patch.date_applied = today()
            if (!row.follow_up) patch.follow_up = addDays(today(), 7)
          }
          onSave(patch)
        }}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
    )
  }
  if (col.type === 'date') {
    const overdue = col.key === 'follow_up' && v && v <= today() && ['Applied', 'Interviewing'].includes(row.status)
    return <input {...common} type="date" className={`cell-input ${overdue ? 'overdue' : ''}`} value={v} onChange={(e) => onSave({ [col.key]: e.target.value })} />
  }
  if (col.type === 'datetime') {
    const local = v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''
    return <input {...common} type="datetime-local" className="cell-input" value={local} onChange={(e) => onSave({ [col.key]: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
  }
  if (col.type === 'doc') {
    const options = docs.filter((d) => col.kinds.includes(d.kind) || d.id === v)
    const current = docs.find((d) => d.id === v)
    return (
      <div className="cell-doc">
        <select {...common} className="cell-input" value={v} onChange={(e) => onSave({ [col.key]: e.target.value })}>
          <option value="">{options.length ? '— choose —' : 'Upload in My documents'}</option>
          {options.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {current && <button className="icon-btn" title="Open" onClick={() => onOpenDoc(current)}><Icon name="external" size={15} /></button>}
      </div>
    )
  }
  if (col.type === 'url') {
    return (
      <div className="cell-doc">
        <input {...common} className="cell-input" value={v} placeholder="https://…" onChange={(e) => onLocal({ [col.key]: e.target.value })} onBlur={(e) => onSave({ [col.key]: e.target.value })} />
        {/^https?:\/\//.test(v) && <a className="icon-btn" href={v} target="_blank" rel="noopener noreferrer" title="Open application page"><Icon name="external" size={15} /></a>}
      </div>
    )
  }
  return <input {...common} className="cell-input" value={v} onChange={(e) => onLocal({ [col.key]: e.target.value })} onBlur={(e) => onSave({ [col.key]: e.target.value })} />
}

function toCsv(rows, docs) {
  const docName = (id) => docs.find((d) => d.id === id)?.name || ''
  const esc = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const head = COLUMNS.map((c) => esc(c.label)).join(',')
  const body = rows.map((r) => COLUMNS.map((c) => esc(c.type === 'doc' ? docName(r[c.key]) : r[c.key])).join(','))
  return [head, ...body].join('\n')
}

export default function Tracker() {
  const { apps, loading, error, setError, add, save, patchLocal, remove } = useApplications()
  const [docs, setDocs] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [q, setQ] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const [prepId, setPrepId] = useState(null)
  const prepApp = apps.find((a) => a.id === prepId)

  useEffect(() => { listDocuments().then(setDocs).catch(() => {}) }, [])

  // A job sent from the browser extension arrives in the URL fragment (#add=...). Ask before saving.
  const [incoming, setIncoming] = useState(null)
  useEffect(() => {
    const m = window.location.hash.match(/^#add=(.+)$/)
    if (!m) return
    try {
      const d = JSON.parse(decodeURIComponent(m[1]))
      const pick = (k, n = 300) => (typeof d[k] === 'string' ? d[k].slice(0, n) : '')
      const url = /^https?:\/\//.test(pick('job_url', 2000)) ? pick('job_url', 2000) : ''
      setIncoming({ title: pick('title'), company: pick('company'), location: pick('location'), salary: pick('salary'), job_url: url, job_description: pick('job_description', 5000), source: 'Browser extension' })
    } catch { /* ignore malformed data */ }
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, apps.filter((a) => a.status === s).length])), [apps])
  const rows = apps.filter((a) =>
    (statusFilter === 'All' || a.status === statusFilter) &&
    (!q || `${a.company} ${a.title} ${a.location} ${a.notes}`.toLowerCase().includes(q.toLowerCase())),
  )
  const dueCount = apps.filter((a) => a.follow_up && a.follow_up <= today() && ['Applied', 'Interviewing'].includes(a.status)).length

  function exportCsv() {
    const blob = new Blob([toCsv(rows, docs)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `job-applications-${today()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="stack-lg">
      <section className="page-head-row">
        <div>
          <h1>Application tracker</h1>
          <p className="muted">Your personal spreadsheet. Every change saves automatically.</p>
        </div>
        <div className="row gap-sm">
          <button className="btn btn-ghost" onClick={() => downloadIcs(eventsFromApps(apps))} disabled={!eventsFromApps(apps).length} title="Interviews, deadlines and follow-ups">
            <Icon name="calendar" size={16} />Add dates to calendar
          </button>
          <button className="btn btn-ghost" onClick={exportCsv} disabled={!rows.length}><Icon name="download" size={16} />Export CSV</button>
          <button className="btn btn-primary" onClick={() => add({}).catch((e) => setError(e.message))}><Icon name="plus" size={16} />Add row</button>
        </div>
      </section>

      {incoming && (
        <div className="card confirm-card stack-sm">
          <h2>Add this job to your tracker?</h2>
          <p><strong>{incoming.title || 'Untitled job'}</strong>{incoming.company && <> at {incoming.company}</>}{incoming.location && <> · {incoming.location}</>}</p>
          {incoming.job_url && <p className="muted small">{incoming.job_url}</p>}
          <div className="row gap-sm">
            <button className="btn btn-primary" onClick={() => { add(incoming).catch((e) => setError(e.message)); setIncoming(null) }}><Icon name="plus" size={16} />Add to tracker</button>
            <button className="btn btn-ghost" onClick={() => setIncoming(null)}>Cancel</button>
          </div>
        </div>
      )}

      {dueCount > 0 && (
        <div className="notice row gap-xs"><Icon name="bell" size={16} /> {dueCount} {dueCount === 1 ? 'application needs' : 'applications need'} a follow-up. They're highlighted below.</div>
      )}

      <div className="status-tabs">
        {['All', ...STATUSES].map((s) => (
          <button key={s} className={`chip ${statusFilter === s ? 'on' : ''}`} onClick={() => setStatusFilter(s)}>
            {s} <span className="chip-count">{s === 'All' ? apps.length : counts[s]}</span>
          </button>
        ))}
        <label className="search small-search">
          <Icon name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tracker" />
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="sheet-wrap card">
        <table className="sheet">
          <thead>
            <tr className="sheet-groups">
              <th rowSpan={2} aria-label="Actions" />
              {GROUPS.map((g) => <th key={g.name} colSpan={g.span} scope="colgroup">{g.name}</th>)}
            </tr>
            <tr className="sheet-cols">
              {COLUMNS.map((c) => <th key={c.key} style={{ minWidth: c.width }}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="row-actions">
                  {confirmId === r.id ? (
                    <span className="row gap-xs">
                      <button className="btn btn-danger small" onClick={() => { remove(r.id); setConfirmId(null) }}>Delete</button>
                      <button className="btn btn-ghost small" onClick={() => setConfirmId(null)}>Keep</button>
                    </span>
                  ) : (
                    <span className="row gap-xs">
                      <button className="btn btn-soft small" onClick={() => setPrepId(r.id)} title="Tailor résumé and cover letter, interview prep, networking, calendar"><Icon name="sparkle" size={14} />Tailor &amp; prep</button>
                      <button className="icon-btn" aria-label="Delete row" title="Delete row" onClick={() => setConfirmId(r.id)}><Icon name="trash" size={16} /></button>
                    </span>
                  )}
                </td>
                {COLUMNS.map((c) => (
                  <td key={c.key}>
                    <Cell col={c} row={r} docs={docs}
                      onSave={(patch) => save(r.id, patch)}
                      onLocal={(patch) => patchLocal(r.id, patch)}
                      onOpenDoc={(d) => openDocument(d).catch((e) => setError(e.message))} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && (
          <div className="empty">
            <Icon name="table" size={28} />
            <h3>{apps.length ? 'Nothing matches this view' : 'Your tracker is empty'}</h3>
            <p className="muted">Add jobs from <strong>Jobs for you</strong> with “Add to tracker”, or click <strong>Add row</strong> for a job you found somewhere else.</p>
          </div>
        )}
      </div>
      {prepApp && <PrepDrawer key={prepApp.id} app={prepApp} onClose={() => setPrepId(null)} onSave={(patch) => save(prepApp.id, patch)} />}
      <p className="muted small">Click <strong>Tailor &amp; prep</strong> on any job for a tailored résumé and cover letter, interview prep and more. Tip: set a row to “Applied” and the date applied and a follow-up one week later are filled in for you.</p>
    </div>
  )
}
