import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import JobCard from '../components/JobCard.jsx'
import FilterPanel from '../components/FilterPanel.jsx'
import { useEnrichedJobs } from '../lib/useEnrichedJobs.js'
import { useApplications } from '../lib/useApplications.js'
import { useAuth } from '../lib/auth.jsx'
import { SORTS, applyFilters, defaultFilters } from '../lib/jobFilters.js'
import { runAgentsNow } from '../lib/agents/client.js'
import { JOBS_UPDATED } from '../lib/useJobs.js'

export default function Jobs() {
  const jobs = useEnrichedJobs()
  const { apps, addJob } = useApplications()
  const { prefs, profile, savePrefs, trial } = useAuth()
  const [searching, setSearching] = useState(false)
  const [searchNote, setSearchNote] = useState('')
  const [filters, setFilters] = useState(() => ({ ...defaultFilters(prefs), ...(profile?.prefs?.savedFilters || {}) }))
  const [showFilters, setShowFilters] = useState(() => window.innerWidth > 860)
  const appliedProfile = useRef(false)
  // Apply the user's saved default filters once their profile has loaded.
  useEffect(() => {
    if (!profile || appliedProfile.current) return
    appliedProfile.current = true
    setFilters((f) => ({ ...defaultFilters(prefs), ...(profile.prefs?.savedFilters || {}), q: f.q }))
  }, [profile]) // eslint-disable-line react-hooks/exhaustive-deps
  const [saveStatus, setSaveStatus] = useState('')
  const [toast, setToast] = useState('')

  const list = useMemo(() => applyFilters(jobs, filters), [jobs, filters])
  const tracked = new Set(apps.map((a) => a.job_ref))

  async function onTrack(job) {
    await addJob(job)
    setToast(`Added “${job.title}” to your tracker`)
    setTimeout(() => setToast(''), 2500)
  }

  async function findNew() {
    setSearching(true); setSearchNote('')
    try {
      const r = await runAgentsNow(prefs)
      window.dispatchEvent(new Event(JOBS_UPDATED))
      setSearchNote(r.done ? 'Search finished. New jobs are at the top.' : 'Still searching. New jobs will appear here in a few minutes.')
    } catch (e) { setSearchNote(e.message) }
    setSearching(false)
  }

  async function onSaveDefault() {
    const { q, ...rest } = filters
    try {
      await savePrefs({ ...prefs, savedFilters: rest })
      setSaveStatus('Saved ✓')
    } catch (e) {
      setSaveStatus(e.message)
    }
    setTimeout(() => setSaveStatus(''), 2500)
  }

  return (
    <div className="stack-lg">
      <section className="page-head">
        <div className="page-head-row">
          <div>
            <h1>Jobs for you</h1>
            <p className="muted">Real roles from company career sites, ranked by how well they fit you. We search every morning using your preferences in My Account.</p>
          </div>
          <button className="btn btn-soft" onClick={findNew} disabled={searching || trial.expired}>
            <Icon name="search" size={16} />{searching ? 'Searching…' : 'Find new jobs'}
          </button>
        </div>
        {searchNote && <p className="notice small">{searchNote}</p>}
      </section>

      <div className="card toolbar">
        <label className="search">
          <Icon name="search" />
          <input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search job title, company or skill" />
        </label>
        <div className="row gap-sm">
          <select className="select-pill" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} aria-label="Sort by">
            {SORTS.map((s) => <option key={s.id} value={s.id}>Sort: {s.label}</option>)}
          </select>
          <button className={`chip ${showFilters ? 'on' : ''}`} onClick={() => setShowFilters(!showFilters)}>
            <Icon name="filter" size={14} /> Filters
          </button>
        </div>
      </div>

      <div className={`jobs-layout ${showFilters ? '' : 'no-filters'}`}>
        {showFilters && (
          <FilterPanel
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters({ ...defaultFilters(prefs), q: filters.q })}
            onSaveDefault={onSaveDefault}
            saveStatus={saveStatus}
          />
        )}
        <div className="stack">
          <p className="muted small">{list.length} {list.length === 1 ? 'job' : 'jobs'}{list.some((j) => j.source === 'Fantastic.jobs') ? ' · live listings from company career sites, via Fantastic.jobs' : list.some((j) => j.source === 'Adzuna') ? ' · live listings via Adzuna' : ' · sample jobs for now: real ones appear after the first search'}</p>
          <div className="grid-jobs">
            {list.map((j) => <JobCard key={j.id} job={j} tracked={tracked.has(j.id)} onTrack={onTrack} />)}
          </div>
          {list.length === 0 && (
            <div className="empty card">
              <Icon name="search" size={28} />
              <h3>No jobs match those filters</h3>
              <p className="muted">Try removing a filter or widening the salary or date range.</p>
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast" role="status"><Icon name="check" size={16} />{toast}</div>}
    </div>
  )
}
