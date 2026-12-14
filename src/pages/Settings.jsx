import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { aiUsedToday } from '../lib/db.js'
import { DAILY_AI_LIMIT, FEATURES, TRIAL_DAYS } from '../config.js'
import { ACCENTS, FONTS, WIDGETS, useTheme } from '../lib/theme.jsx'
import { CANDIDATE_TYPES, CONTRACTS, INDUSTRIES, WORKPLACES } from '../lib/jobFilters.js'
import {
  currentSubscription, disablePush, enablePush, isIos, isStandalone, pushConfigured, pushSupported, sendTestNotification,
} from '../lib/push.js'

function Segmented({ value, options, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={String(o.value)} role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Setting({ title, hint, children }) {
  return (
    <div className="setting">
      <div><strong>{title}</strong>{hint && <p className="muted small">{hint}</p>}</div>
      <div className="setting-control">{children}</div>
    </div>
  )
}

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

function Notifications() {
  const { profile, updateProfile, demo } = useAuth()
  const [on, setOn] = useState(false)
  const [msg, setMsg] = useState('')
  const supported = pushSupported()

  useEffect(() => {
    currentSubscription().then((s) => setOn(Boolean(s) && profile?.notify_daily !== false)).catch(() => {})
  }, [profile?.notify_daily])

  async function toggle() {
    setMsg('')
    try {
      if (on) {
        await disablePush()
        await updateProfile({ notify_daily: false })
        setOn(false)
        setMsg('Daily notifications are off.')
      } else {
        await enablePush()
        await updateProfile({ notify_daily: true })
        setOn(true)
        setMsg('You’re all set. Expect one update a day, around 8 AM Eastern.')
      }
    } catch (e) {
      setMsg(e.message)
    }
  }

  return (
    <section className="card stack" id="notifications">
      <h2 className="row gap-xs"><Icon name="bell" size={18} /> Notifications</h2>
      <Setting title="Daily update on this device" hint="One notification a day with new job matches and follow-ups that are due. Never more.">
        <button type="button" className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={toggle}
          disabled={!supported || (!pushConfigured() && !on) || demo}>
          <span />
        </button>
      </Setting>
      {!supported && <p className="muted small">This browser doesn’t support notifications.</p>}
      {supported && !pushConfigured() && <p className="muted small">Notifications will be available once the site owner finishes setting them up.</p>}
      {demo && <p className="muted small">Notifications need a real account (demo mode can’t receive them).</p>}
      {isIos() && !isStandalone() && (
        <p className="notice small">On iPhone or iPad: tap Share → <strong>Add to Home Screen</strong>, open Stride from there, then turn this on.</p>
      )}
      {msg && <p className="small" aria-live="polite">{msg}</p>}
      {supported && (
        <div>
          <button type="button" className="link-btn" onClick={() => sendTestNotification().catch((e) => setMsg(e.message))}>
            Send me a test notification
          </button>
        </div>
      )}
      <p className="muted small">You can turn notifications on separately on each device: your phone, your laptop, and so on.</p>
    </section>
  )
}

function Plan() {
  const { trial, user } = useAuth()
  const [used, setUsed] = useState(0)
  useEffect(() => { if (user) aiUsedToday(user.id).then(setUsed).catch(() => {}) }, [user])
  const left = Math.max(0, DAILY_AI_LIMIT - used)
  return (
    <section className="card stack" id="plan">
      <h2 className="row gap-xs"><Icon name="sparkle" size={18} /> Your plan</h2>
      <div className="setting">
        <div>
          <strong>Free trial</strong>
          <p className="muted small">
            {trial.expired
              ? 'Your free trial has ended. Paid plans are coming soon.'
              : `${TRIAL_DAYS} days free. ${trial.daysLeft} ${trial.daysLeft === 1 ? 'day' : 'days'} left${trial.endsAt ? `, ends ${trial.endsAt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}` : ''}.`}
          </p>
        </div>
        <span className={`pill ${trial.expired ? 'pill-warn' : ''}`}>{trial.expired ? 'Ended' : 'Active'}</span>
      </div>
      <div className="setting">
        <div style={{ flex: 1 }}>
          <strong>AI tailorings today</strong>
          <p className="muted small">Résumés, cover letters, interview prep and networking messages. Up to {DAILY_AI_LIMIT} a day; resets at midnight (UTC).</p>
          <div className="plan-meter" aria-hidden="true"><span style={{ width: `${(Math.min(used, DAILY_AI_LIMIT) / DAILY_AI_LIMIT) * 100}%` }} /></div>
        </div>
        <span className="pill">{left} of {DAILY_AI_LIMIT} left</span>
      </div>
    </section>
  )
}

function AccountSecurity() {
  const { updatePassword, demo, user } = useAuth()
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  async function onSubmit(e) {
    e.preventDefault()
    if (pw.length < 8) return setMsg('Use at least 8 characters.')
    try {
      await updatePassword(pw)
      setPw('')
      setMsg('Password updated ✓')
    } catch (err) {
      setMsg(err.message)
    }
  }
  return (
    <form className="card stack" onSubmit={onSubmit}>
      <h2 className="row gap-xs"><Icon name="lock" size={18} /> Account &amp; security</h2>
      <p className="muted small">Signed in as {user?.email}.</p>
      <div className="row gap-sm wrap">
        <input type="password" className="text-input" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" autoComplete="new-password" disabled={demo} />
        <button className="btn btn-ghost" disabled={demo}>Change password</button>
        <span className="small" aria-live="polite">{msg}</span>
      </div>
    </form>
  )
}

export default function Settings() {
  const { theme, update, reset } = useTheme()
  const { user, prefs: savedPrefs, savePrefs, updateName, profile } = useAuth()
  const [prefs, setPrefs] = useState(savedPrefs)
  const [name, setName] = useState(user?.user_metadata?.full_name || '')
  const [status, setStatus] = useState('')
  const location = useLocation()

  useEffect(() => { setPrefs(savedPrefs) }, [profile]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' }), 50)
  }, [location.hash])

  const setP = (k) => (e) => setPrefs({ ...prefs, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setV = (k) => (v) => setPrefs({ ...prefs, [k]: v })
  const toggleWidget = (id) =>
    update({ widgets: theme.widgets.includes(id) ? theme.widgets.filter((w) => w !== id) : [...theme.widgets, id] })

  async function onSave(e) {
    e.preventDefault()
    setStatus('Saving…')
    try {
      await savePrefs({ ...prefs, skills: (prefs.skills || []).map((x) => x.trim()).filter(Boolean) })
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
        <h1>My Account</h1>
        <p className="muted">Your plan, what you're looking for, and how Stride looks. Everything is saved to your account, so it follows you to every device.</p>
      </section>

      <Plan />

      <form className="card stack" id="preferences" onSubmit={onSave}>
        <h2>What you're looking for</h2>
        <p className="muted small">We use this to rank jobs and set your default filters.</p>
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
            <span>Minimum yearly salary (USD)</span>
            <input type="number" min="0" step="1000" value={prefs.minSalary} onChange={setP('minSalary')} placeholder="45000" />
          </label>
          <label className="field">
            <span>I am a…</span>
            <select value={prefs.candidateType} onChange={setP('candidateType')}>
              {CANDIDATE_TYPES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          <span>My skills (comma separated)</span>
          <input value={(prefs.skills || []).join(', ')} onChange={(e) => setPrefs({ ...prefs, skills: e.target.value.split(',').map((x) => x.trimStart()) })}
            placeholder="e.g. SQL, Excel, Canva, customer service, Python" />
          <small className="muted">Used with your uploaded résumé to calculate match scores and spot missing skills.</small>
        </label>
        <div className="field"><span>Workplace</span><Chips options={WORKPLACES} value={prefs.workplace} onChange={setV('workplace')} /></div>
        <div className="field"><span>Contract types</span><Chips options={CONTRACTS} value={prefs.contracts} onChange={setV('contracts')} /></div>
        <div className="field"><span>Fields / industries</span><Chips options={INDUSTRIES} value={prefs.industries} onChange={setV('industries')} /></div>
        <label className="check">
          <input type="checkbox" checked={prefs.entryLevelOnly} onChange={setP('entryLevelOnly')} />
          <span>Hide “entry level” jobs that ask for 3+ years of experience</span>
        </label>
        <div className="row gap-sm">
          <button className="btn btn-primary">Save preferences</button>
          <span className="muted small" aria-live="polite">{status}</span>
        </div>
      </form>

      <section className="card stack">
        <h2>Look &amp; feel</h2>
        <Setting title="Accent color" hint="Buttons, highlights and links.">
          <div className="swatches">
            {ACCENTS.map((a) => (
              <button type="button" key={a.id} className={`swatch ${theme.accent === a.id ? 'on' : ''}`}
                style={{ '--swatch': a.color }} onClick={() => update({ accent: a.id })} aria-label={a.name} title={a.name}>
                {theme.accent === a.id && <Icon name="check" size={14} />}
              </button>
            ))}
            <label className={`swatch swatch-custom ${theme.accent === 'custom' ? 'on' : ''}`} style={{ '--swatch': theme.customAccent }} title="Pick your own color">
              <input type="color" value={theme.customAccent} onChange={(e) => update({ accent: 'custom', customAccent: e.target.value })} aria-label="Custom color" />
              {theme.accent === 'custom' ? <Icon name="check" size={14} /> : <Icon name="plus" size={14} />}
            </label>
          </div>
        </Setting>
        <Setting title="Appearance" hint="Light, dark, or match your device.">
          <Segmented label="Appearance" value={theme.mode} onChange={(v) => update({ mode: v })}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]} />
        </Setting>
        <Setting title="Font" hint="Pick the style that's easiest for you to read.">
          <Segmented label="Font" value={theme.font} onChange={(v) => update({ font: v })} options={FONTS.map((f) => ({ value: f.id, label: f.name }))} />
        </Setting>
        <Setting title="Text size">
          <Segmented label="Text size" value={theme.textSize} onChange={(v) => update({ textSize: v })}
            options={[{ value: 'small', label: 'Small' }, { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }, { value: 'xlarge', label: 'Extra large' }]} />
        </Setting>
        <Setting title="Corners">
          <Segmented label="Corners" value={theme.corners} onChange={(v) => update({ corners: v })}
            options={[{ value: 'sharp', label: 'Sharp' }, { value: 'soft', label: 'Soft' }, { value: 'round', label: 'Round' }]} />
        </Setting>
        <Setting title="Density" hint="How much space between things.">
          <Segmented label="Density" value={theme.density} onChange={(v) => update({ density: v })}
            options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
        </Setting>
        <Setting title="High contrast" hint="Stronger text and borders.">
          <button type="button" className={`switch ${theme.contrast === 'high' ? 'on' : ''}`} role="switch" aria-checked={theme.contrast === 'high'}
            onClick={() => update({ contrast: theme.contrast === 'high' ? 'normal' : 'high' })}><span /></button>
        </Setting>
        <Setting title="Reduce motion" hint="Turn off animations.">
          <button type="button" className={`switch ${theme.reduceMotion ? 'on' : ''}`} role="switch" aria-checked={theme.reduceMotion}
            onClick={() => update({ reduceMotion: !theme.reduceMotion })}><span /></button>
        </Setting>
      </section>

      <section className="card stack">
        <h2>Layout</h2>
        <Setting title="Open the app on" hint="The page you see first after signing in.">
          <Segmented label="Start page" value={theme.startPage} onChange={(v) => update({ startPage: v })}
            options={[{ value: '/app', label: 'Home' }, { value: '/app/jobs', label: 'Jobs' }, { value: '/app/tracker', label: 'Tracker' }]} />
        </Setting>
        <Setting title="Home page sections" hint="Show only what helps you.">
          <div className="chips">
            {WIDGETS.map((w) => (
              <button type="button" key={w.id} className={`chip ${theme.widgets.includes(w.id) ? 'on' : ''}`} onClick={() => toggleWidget(w.id)}>{w.name}</button>
            ))}
          </div>
        </Setting>
        <div><button type="button" className="link-btn" onClick={reset}>Reset look and layout to default</button></div>
      </section>


      {FEATURES.notifications && <Notifications />}
      <AccountSecurity />
    </div>
  )
}
