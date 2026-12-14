// "Your updates" on the dashboard: what the background helpers found today.
// The helpers run on their own every morning (and once when you first open the app that day).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { renderMarkdown } from '../lib/prep.js'
import { updateApplication, uploadDocument } from '../lib/db.js'
import { agentById, UPDATE_LABEL } from '../lib/agents/catalog.js'
import { deleteAgentEvent, ensureDailyRun, listAgentEvents, markEventsRead } from '../lib/agents/client.js'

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
const label = (id) => UPDATE_LABEL[id] || 'Update'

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

function UpdateItem({ ev, onDelete }) {
  const icon = agentById[ev.agent]?.icon || 'sparkle'
  const [open, setOpen] = useState(false)
  const hasMore = ev.data?.markdown || ev.data?.resume || ev.data?.cover_letter
  return (
    <li className={`agent-event kind-${ev.kind} ${ev.read_at ? '' : 'unread'}`}>
      <span className="agent-avatar" aria-hidden="true"><Icon name={icon} size={16} /></span>
      <div className="agent-event-main">
        <div className="agent-event-meta"><strong>{label(ev.agent)}</strong><span className="muted">· {timeAgo(ev.created_at)}</span>{!ev.read_at && <span className="dot" aria-label="New" />}</div>
        <p className="agent-event-title">{ev.title}</p>
        {ev.kind === 'briefing' && ev.data?.items ? (
          <ol className="briefing-list">{ev.data.items.map((it, i) => <li key={i}><strong>{label(it.agent)}:</strong> {it.title}</li>)}</ol>
        ) : ev.body && <p className="muted small">{ev.body}</p>}
        <div className="row gap-sm small">
          {['scout', 'connector', 'compass'].includes(ev.agent) && <Link to="/app/jobs" className="link-btn">See jobs</Link>}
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

export default function Updates() {
  const { prefs, trial } = useAuth()
  const [events, setEvents] = useState(null)
  const [working, setWorking] = useState(false)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let live = true
    const load = () => listAgentEvents().then((e) => live && setEvents(e)).catch(() => live && setEvents([]))
    load()
    if (!trial.expired) {
      ensureDailyRun(prefs, () => live && setWorking(true)).then((ran) => { if (live) { setWorking(false); if (ran) load() } }).catch(() => live && setWorking(false))
    }
    return () => { live = false }
  }, [])

  useEffect(() => {
    const unread = (events || []).filter((e) => !e.read_at).map((e) => e.id)
    if (!unread.length) return
    const t = setTimeout(() => markEventsRead(unread), 4000)
    return () => clearTimeout(t)
  }, [events])

  async function remove(id) {
    setEvents(events.filter((e) => e.id !== id))
    try { await deleteAgentEvent(id) } catch { /* it will reappear on reload */ }
  }

  if (!events) return null
  // Newest briefing first, then the rest; the briefing already summarizes them.
  const briefing = events.find((e) => e.kind === 'briefing')
  const rest = events.filter((e) => e.kind !== 'briefing' && !(e.agent === 'conductor'))
  const shown = all ? rest : rest.slice(0, 4)
  const unread = events.filter((e) => !e.read_at).length

  return (
    <section className="card stack" aria-label="Your updates">
      <div className="row gap-sm">
        <h2 className="grow-1 row gap-xs"><Icon name="sparkle" size={18} /> Your updates</h2>
        {unread > 0 && <span className="pill">{unread} new</span>}
      </div>
      {working && <p className="muted small">Checking for new jobs and reviewing your tracker…</p>}
      {briefing || rest.length ? (
        <>
          <ul className="agent-events">
            {briefing && <UpdateItem ev={briefing} onDelete={remove} />}
            {shown.map((ev) => <UpdateItem key={ev.id} ev={ev} onDelete={remove} />)}
          </ul>
          {rest.length > 4 && <button className="link-btn" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${rest.length} updates`}</button>}
        </>
      ) : !working && (
        <p className="muted">Nothing new yet. Every morning we look for fresh jobs, check them for scams and visa rules, and review your tracker. What we find shows up here.</p>
      )}
    </section>
  )
}
