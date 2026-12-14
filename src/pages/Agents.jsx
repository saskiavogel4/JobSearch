import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { aiStatus } from '../lib/ai.js'
import { renderMarkdown } from '../lib/prep.js'
import { updateApplication, uploadDocument } from '../lib/db.js'
import { AGENTS, agentById, enabledMap } from '../lib/agents/catalog.js'
import { deleteAgentEvent, getAgentSettings, latestAgentRun, listAgentEvents, markEventsRead, runAgentsNow, saveAgentEnabled } from '../lib/agents/client.js'

function timeAgo(iso) {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

const plain = (md) => md.split('## Notes for you')[0].replace(/^#+\s*/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').trim()

function Drafts({ ev }) {
  const { user } = useAuth()
  const [tab, setTab] = useState(ev.data.resume ? 'resume' : 'cover_letter')
  const [msg, setMsg] = useState('')
  const text = ev.data[tab] || ''
  const file = `${tab === 'resume' ? 'Resume' : 'Cover-letter'}-${(ev.title.split(' at ').pop() || 'job').replace(/\W+/g, '-')}.txt`
  async function save() {
    try {
      const doc = await uploadDocument(user.id, new File([plain(text)], file, { type: 'text/plain' }), tab)
      if (ev.application_id) await updateApplication(ev.application_id, { [tab === 'resume' ? 'resume_doc_id' : 'cover_letter_doc_id']: doc.id })
      setMsg(`Saved as ${file}${ev.application_id ? ' and linked in your tracker' : ''}.`)
    } catch (e) { setMsg(e.message) }
  }
  return (
    <div className="stack-sm">
      <div className="row gap-xs">
        {['resume', 'cover_letter'].filter((k) => ev.data[k]).map((k) => (
          <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{k === 'resume' ? 'Résumé' : 'Cover letter'}</button>
        ))}
        <button className="btn btn-soft small" onClick={save}><Icon name="file" size={14} />Save to my documents</button>
      </div>
      {msg && <p className="ok small">{msg}</p>}
      <div className="prose agent-draft" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />
    </div>
  )
}

function EventItem({ ev, onDelete }) {
  const agent = agentById[ev.agent] || { name: ev.agent, icon: 'sparkle' }
  const [open, setOpen] = useState(false)
  const hasMore = ev.data?.markdown || ev.data?.resume || ev.data?.cover_letter
  return (
    <li className={`agent-event kind-${ev.kind} ${ev.read_at ? '' : 'unread'}`}>
      <span className="agent-avatar" aria-hidden="true"><Icon name={agent.icon} size={16} /></span>
      <div className="agent-event-main">
        <div className="agent-event-meta"><strong>{agent.name}</strong><span className="muted">· {timeAgo(ev.created_at)}</span>{!ev.read_at && <span className="dot" aria-label="New" />}</div>
        <p className="agent-event-title">{ev.title}</p>
        {ev.kind === 'briefing' && ev.data?.items ? (
          <ol className="briefing-list">{ev.data.items.map((it, i) => <li key={i}><strong>{agentById[it.agent]?.name}:</strong> {it.title}</li>)}</ol>
        ) : ev.body && <p className="muted small">{ev.body}</p>}
        <div className="row gap-sm small">
          {ev.agent === 'scout' && <Link to="/app/jobs" className="link-btn">See jobs</Link>}
          {ev.agent === 'connector' && <Link to="/app/jobs" className="link-btn">See top picks</Link>}
          {ev.agent === 'compass' && <Link to="/app/jobs" className="link-btn">Open filters</Link>}
          {ev.application_id && <Link to="/app/tracker" className="link-btn">Open tracker</Link>}
          {ev.data?.practice && <Link to={`/app/interview?job=${ev.application_id}`} className="link-btn">Practice out loud</Link>}
          {hasMore && <button className="link-btn" onClick={() => setOpen(!open)}>{open ? 'Hide' : ev.agent === 'tailor' ? 'Read drafts' : 'Read notes'}</button>}
        </div>
        {open && ev.data?.markdown && <div className="prose agent-draft" dangerouslySetInnerHTML={{ __html: renderMarkdown(ev.data.markdown) }} />}
        {open && (ev.data?.resume || ev.data?.cover_letter) && <Drafts ev={ev} />}
      </div>
      <button className="icon-btn" onClick={() => onDelete(ev.id)} aria-label="Remove"><Icon name="x" size={16} /></button>
    </li>
  )
}

function TeamTalk({ run }) {
  const [open, setOpen] = useState(false)
  if (!run?.messages?.length) return null
  const label = (id) => (id === 'all' ? 'everyone' : id === 'user' ? 'you' : id.split(',').map((x) => agentById[x]?.name || x).join(', '))
  const shown = open ? run.messages : run.messages.slice(0, 5)
  return (
    <section className="card stack">
      <div className="row gap-sm">
        <h2 className="grow-1">How your agents worked together</h2>
        <span className="muted small">{timeAgo(run.created_at)}</span>
      </div>
      <p className="muted small">Conductor, the orchestrator, plans each run and passes work between the agents. Here’s what they said to each other.</p>
      <ol className="team-talk">
        {shown.map((m, i) => (
          <li key={i} className={m.from === 'conductor' ? 'from-conductor' : ''}>
            <span className="agent-avatar sm" aria-hidden="true"><Icon name={agentById[m.from]?.icon || 'sparkle'} size={13} /></span>
            <div><span className="small"><strong>{agentById[m.from]?.name || m.from}</strong> <span className="muted">to {label(m.to)}</span></span><p>{m.text}</p></div>
          </li>
        ))}
      </ol>
      {run.messages.length > 5 && <button className="link-btn" onClick={() => setOpen(!open)}>{open ? 'Show less' : `Show all ${run.messages.length} messages`}</button>}
    </section>
  )
}

export default function Agents() {
  const { user, prefs, trial, demo } = useAuth()
  const [settings, setSettings] = useState(null)
  const [events, setEvents] = useState([])
  const [ai, setAi] = useState(false)
  const [running, setRunning] = useState(false)
  const [note, setNote] = useState('')
  const [run, setRun] = useState(null)

  const load = () => Promise.all([getAgentSettings().then(setSettings), listAgentEvents().then(setEvents), latestAgentRun().then(setRun)]).catch((e) => setNote(e.message))
  useEffect(() => { load(); aiStatus().then((s) => setAi(Boolean(s.configured))) }, [])
  useEffect(() => {
    const unread = events.filter((e) => !e.read_at).map((e) => e.id)
    if (!unread.length) return
    const t = setTimeout(() => markEventsRead(unread), 2500)
    return () => clearTimeout(t)
  }, [events])

  const on = enabledMap(settings?.enabled || {})
  async function toggle(id) {
    const next = { ...(settings?.enabled || {}), [id]: !on[id] }
    setSettings({ ...settings, enabled: next })
    try { await saveAgentEnabled(user.id, next) } catch (e) { setNote(e.message) }
  }

  async function runNow() {
    setRunning(true); setNote('')
    try {
      const r = await runAgentsNow(prefs)
      await load()
      setNote(r.done ? 'Your agents are done. New findings are at the top.' : 'Your agents are still working. Check back in a few minutes.')
    } catch (e) { setNote(e.message) }
    setRunning(false)
  }

  async function remove(id) {
    setEvents(events.filter((e) => e.id !== id))
    try { await deleteAgentEvent(id) } catch (e) { setNote(e.message) }
  }

  const unread = events.filter((e) => !e.read_at).length
  return (
    <div className="stack-lg">
      <section className="page-head-row">
        <div>
          <h1>Your agents</h1>
          <p className="muted">Helpers that work in the background every morning, so you can focus on applying. They only ever see your own data, and nothing is sent to anyone for you.</p>
        </div>
        <button className="btn btn-primary" onClick={runNow} disabled={running || trial.expired}>
          <Icon name="sparkle" size={16} />{running ? 'Agents working…' : 'Run now'}
        </button>
      </section>
      <p className="muted small">
        {settings?.last_run_at ? `Last run ${timeAgo(settings.last_run_at)}.` : 'Not run yet.'} They run automatically every day at about 6 AM Eastern.
        {demo && ' In demo mode, Scout uses sample jobs and the AI agents are off.'}
      </p>
      {note && <p className="notice small">{note}</p>}

      <section className="card stack">
        <div className="row gap-sm"><h2 className="grow-1">Inbox</h2>{unread > 0 && <span className="pill">{unread} new</span>}</div>
        {events.length ? (
          <ul className="agent-events">{events.map((ev) => <EventItem key={ev.id} ev={ev} onDelete={remove} />)}</ul>
        ) : (
          <div className="empty">
            <Icon name="sparkle" size={28} />
            <h3>Nothing here yet</h3>
            <p>Press <strong>Run now</strong> to see what your agents find, or check back tomorrow morning.</p>
          </div>
        )}
      </section>

      <TeamTalk run={run} />

      <section className="stack">
        <h2>The team</h2>
        <div className="agent-grid">
          {AGENTS.map((a) => (
            <article key={a.id} className={`card agent-card ${on[a.id] ? '' : 'off'}`}>
              <div className="row gap-sm agent-card-head">
                <span className="agent-avatar lg" aria-hidden="true"><Icon name={a.icon} size={20} /></span>
                <div className="grow-1">
                  <h3>{a.name}</h3>
                  <p className="muted small">{a.role}</p>
                </div>
                {a.locked
                  ? <span className="pill">Always on</span>
                  : <button type="button" className={`switch ${on[a.id] ? 'on' : ''}`} role="switch" aria-checked={on[a.id]} aria-label={`${a.name} on or off`} onClick={() => toggle(a.id)}><span /></button>}
              </div>
              <p className="small">{a.does}</p>
              <div className="row gap-xs agent-tags">
                {a.ai && <span className={`tag ${ai ? 'tag-accent' : ''}`}>{ai ? 'Uses AI' : 'Waiting for AI setup'}</span>}
                {a.usesLimit && <span className="tag">Uses daily tailorings</span>}
                {a.onDemand && <span className="tag">On request</span>}
              </div>
              {a.id === 'connector' && <p className="muted small">Open a job in your <Link to="/app/tracker">tracker</Link>, choose <strong>Tailor &amp; prep</strong>, then <strong>Networking</strong> → <strong>Find who to contact</strong>.</p>}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
