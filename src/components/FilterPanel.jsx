import Icon from './Icon.jsx'
import {
  AUTH_OPTIONS, CONTRACTS, INDUSTRIES, POSTED, REGIONS, WORKPLACES, activeFilterCount,
} from '../lib/jobFilters.js'

function Chips({ options, value, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  return (
    <div className="chips">
      {options.map((o) => (
        <button type="button" key={o} className={`chip ${value.includes(o) ? 'on' : ''}`} onClick={() => toggle(o)}>{o}</button>
      ))}
    </div>
  )
}

export default function FilterPanel({ filters, onChange, onReset, onSaveDefault, saveStatus }) {
  const set = (k) => (v) => onChange({ ...filters, [k]: v })
  const count = activeFilterCount(filters)
  return (
    <div className="card filter-panel stack">
      <div className="row between">
        <h2 className="row gap-xs"><Icon name="filter" size={17} /> Filters {count > 0 && <span className="pill">{count}</span>}</h2>
        <button className="link-btn" onClick={onReset}>Clear all</button>
      </div>

      <div className="filter-group">
        <label className="field">
          <span>Location (city, state or country)</span>
          <input value={filters.location} onChange={(e) => set('location')(e.target.value)} placeholder="e.g. Ohio, Tampa, Germany" />
        </label>
        <div className="field">
          <span>Region</span>
          <select value={filters.region} onChange={(e) => set('region')(e.target.value)}>
            {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <span>Work authorization</span>
        <select value={filters.auth} onChange={(e) => set('auth')(e.target.value)}>
          {AUTH_OPTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
        <small className="muted">For international students and workers. Set your default under Personalize.</small>
      </div>

      <div className="field"><span>Workplace</span><Chips options={WORKPLACES} value={filters.workplace} onChange={set('workplace')} /></div>
      <div className="field"><span>Contract type</span><Chips options={CONTRACTS} value={filters.contract} onChange={set('contract')} /></div>
      <div className="field"><span>Field / industry</span><Chips options={INDUSTRIES} value={filters.industry} onChange={set('industry')} /></div>

      <div className="filter-group">
        <label className="field">
          <span>Minimum salary: {filters.minSalary ? `$${Math.round(filters.minSalary / 1000)}k` : 'any'}</span>
          <input type="range" min="0" max="100000" step="5000" value={filters.minSalary} onChange={(e) => set('minSalary')(Number(e.target.value))} />
        </label>
        <div className="field">
          <span>Date posted</span>
          <select value={filters.posted} onChange={(e) => set('posted')(e.target.value)}>
            {POSTED.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>
      </div>

      <label className="check">
        <input type="checkbox" checked={!!filters.hideGhost} onChange={(e) => set('hideGhost')(e.target.checked)} />
        <span>Hide likely ghost jobs (old, reposted or vague)</span>
      </label>

      <div className="row gap-sm">
        <button className="btn btn-ghost" onClick={onSaveDefault}>Save as my default</button>
        <span className="muted small" aria-live="polite">{saveStatus}</span>
      </div>
    </div>
  )
}
