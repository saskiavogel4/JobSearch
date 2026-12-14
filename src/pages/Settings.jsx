import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { ACCENTS, useTheme } from '../lib/theme.jsx'

const WORKPLACES = ['Remote', 'Hybrid', 'On-site']

function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function Settings() {
  const { theme, update, reset } = useTheme()
  const { user, getPrefs, savePrefs, updateName } = useAuth()
  const [prefs, setPrefs] = useState(getPrefs())
  const [name, setName] = useState(user?.user_metadata?.full_name || '')
  const [status, setStatus] = useState('')
  const location = useLocation()
  useEffect(() => {
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash])

  const setP = (k) => (e) => setPrefs({ ...prefs, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const toggleWorkplace = (w) =>
    setPrefs((p) => ({ ...p, workplace: p.workplace.includes(w) ? p.workplace.filter((x) => x !== w) : [...p.workplace, w] }))

  async function onSave(e) {
    e.preventDefault()
    setStatus('Saving…')
    try {
      await savePrefs(prefs)
      if (name !== (user?.user_metadata?.full_name || '')) await updateName(name)
      setStatus('Saved ✓')
    } catch (err) {
      setStatus(err.message)
    }
    setTimeout(() => setStatus(''), 2500)
  }

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Personalize</h1>
        <p className="muted">Make it look and work the way you like. Changes apply instantly.</p>
      </section>

      <section className="card stack">
        <h2>Look &amp; feel</h2>
        <div className="setting">
          <div><strong>Accent color</strong><p className="muted small">Used for buttons, highlights and links.</p></div>
          <div className="swatches">
            {ACCENTS.map((a) => (
              <button key={a.id} className={`swatch ${theme.accent === a.id ? 'on' : ''}`}
                style={{ '--swatch': a.color }} onClick={() => update({ accent: a.id })}
                aria-label={a.name} title={a.name}>
                {theme.accent === a.id && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        </div>
        <div className="setting">
          <div><strong>Appearance</strong><p className="muted small">Light, dark, or match your device.</p></div>
          <Segmented value={theme.mode} onChange={(v) => update({ mode: v })}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]} />
        </div>
        <div className="setting">
          <div><strong>Text size</strong><p className="muted small">Larger text is easier on tired eyes.</p></div>
          <Segmented value={theme.textSize} onChange={(v) => update({ textSize: v })}
            options={[{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }]} />
        </div>
        <div className="setting">
          <div><strong>Density</strong><p className="muted small">How much space between things.</p></div>
          <Segmented value={theme.density} onChange={(v) => update({ density: v })}
            options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </div>
        <div><button className="link-btn" onClick={reset}>Reset to default look</button></div>
      </section>

      <form className="card stack" id="preferences" onSubmit={onSave}>
        <h2>What you're looking for</h2>
        <p className="muted small">We use this to rank jobs. You can change it any time.</p>
        <label className="field">
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Roles or job titles</span>
            <input value={prefs.roles} onChange={setP('roles')} placeholder="e.g. Marketing coordinator, Data analyst" />
          </label>
          <label className="field">
            <span>Location</span>
            <input value={prefs.location} onChange={setP('location')} placeholder="e.g. Columbus, OH or Tampa, FL" />
          </label>
          <label className="field">
            <span>Minimum yearly salary</span>
            <input type="number" min="0" step="1000" value={prefs.minSalary} onChange={setP('minSalary')} placeholder="45000" />
          </label>
          <div className="field">
            <span>Workplace</span>
            <div className="chips">
              {WORKPLACES.map((w) => (
                <button type="button" key={w} className={`chip ${prefs.workplace.includes(w) ? 'on' : ''}`} onClick={() => toggleWorkplace(w)}>{w}</button>
              ))}
            </div>
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={prefs.entryLevelOnly} onChange={setP('entryLevelOnly')} />
          <span>Hide “entry level” jobs that ask for 3+ years of experience</span>
        </label>
        <div className="row gap-sm">
          <button className="btn btn-primary">Save preferences</button>
          <span className="muted small" aria-live="polite">{status}</span>
        </div>
      </form>
    </div>
  )
}
