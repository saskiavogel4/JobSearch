import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useApplications } from '../lib/useApplications.js'
import { STATUSES } from '../lib/db.js'

const DAY = 86400000
function weekStart(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)) // Monday
  return x
}
const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

function WeeklyChart({ weeks }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(4, ...weeks.map((w) => w.count))
  const W = 640, H = 220, padL = 28, padB = 26, padT = 12
  const bw = (W - padL) / weeks.length
  const y = (v) => H - padB - (v / max) * (H - padB - padT)
  const ticks = [0, Math.round(max / 2), max]
  return (
    <div className="chart-wrap" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Applications sent per week, last 8 weeks" className="chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={padL - 6} y={y(t) + 4} className="axis" textAnchor="end">{t}</text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const x = padL + i * bw + bw * 0.25
          const h = H - padB - y(w.count)
          const r = Math.min(4, h / 2)
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={padL + i * bw} y={padT} width={bw} height={H - padB - padT} fill="transparent" />
              {w.count > 0 && (
                <path className={`bar ${hover === i ? 'on' : ''}`}
                  d={`M${x},${H - padB} V${y(w.count) + r} Q${x},${y(w.count)} ${x + r},${y(w.count)} H${x + bw * 0.5 - r} Q${x + bw * 0.5},${y(w.count)} ${x + bw * 0.5},${y(w.count) + r} V${H - padB} Z`} />
              )}
              <text x={padL + i * bw + bw / 2} y={H - 8} className="axis" textAnchor="middle">{fmt(w.start)}</text>
            </g>
          )
        })}
        <line x1={padL} x2={W} y1={H - padB} y2={H - padB} className="baseline" />
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: `${((padL + hover * bw + bw / 2) / W) * 100}%` }}>
          <strong>{weeks[hover].count}</strong> sent · week of {fmt(weeks[hover].start)}
        </div>
      )}
    </div>
  )
}

export default function Progress() {
  const { apps } = useApplications()
  const [showTable, setShowTable] = useState(false)

  const stats = useMemo(() => {
    const applied = apps.filter((a) => a.date_applied || ['Applied', 'Interviewing', 'Offer', 'Rejected'].includes(a.status))
    const responded = applied.filter((a) => ['Interviewing', 'Offer', 'Rejected'].includes(a.status))
    const thisWeek = weekStart(new Date())
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const start = new Date(thisWeek.getTime() - (7 - i) * 7 * DAY)
      const end = new Date(start.getTime() + 7 * DAY)
      return { start, count: applied.filter((a) => a.date_applied && new Date(a.date_applied) >= start && new Date(a.date_applied) < end).length }
    })
    return {
      applied: applied.length,
      responseRate: applied.length ? Math.round((responded.length / applied.length) * 100) : 0,
      interviews: apps.filter((a) => a.status === 'Interviewing' || a.interview_at).length,
      offers: apps.filter((a) => a.status === 'Offer').length,
      weeks,
      thisWeek: weeks[7].count,
      byStatus: STATUSES.map((s) => ({ s, n: apps.filter((a) => a.status === s).length })),
    }
  }, [apps])

  const maxStatus = Math.max(1, ...stats.byStatus.map((x) => x.n))
  const msg = stats.thisWeek === 0
    ? 'A fresh week. Even one thoughtful application counts.'
    : stats.thisWeek < 5
      ? `${stats.thisWeek} sent this week. Steady progress is real progress.`
      : `${stats.thisWeek} applications this week. That's real effort. Remember to rest too.`

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Your progress</h1>
        <p className="muted">Effort is what you control. Here’s yours.</p>
      </section>

      <div className="card card-accent row gap-sm"><Icon name="heart" size={18} /><p>{msg}</p></div>

      <section className="grid-4">
        <div className="card stat"><span className="muted">Applications sent</span><strong>{stats.applied}</strong></div>
        <div className="card stat"><span className="muted">Response rate</span><strong>{stats.responseRate}%</strong><span className="muted small">Replies (interview, offer or rejection) ÷ applications</span></div>
        <div className="card stat"><span className="muted">Interviews</span><strong>{stats.interviews}</strong></div>
        <div className="card stat"><span className="muted">Offers</span><strong>{stats.offers}</strong></div>
      </section>

      <section className="card stack">
        <div className="row between">
          <h2>Applications per week</h2>
          <button className="link-btn" onClick={() => setShowTable(!showTable)}>{showTable ? 'Show chart' : 'Show as table'}</button>
        </div>
        {showTable ? (
          <table className="simple-table">
            <thead><tr><th>Week of</th><th>Applications</th></tr></thead>
            <tbody>{stats.weeks.map((w, i) => <tr key={i}><td>{fmt(w.start)}</td><td>{w.count}</td></tr>)}</tbody>
          </table>
        ) : (
          <WeeklyChart weeks={stats.weeks} />
        )}
        <p className="muted small">Counts use the “Date applied” column in your tracker.</p>
      </section>

      <section className="card stack">
        <h2>Where your applications stand</h2>
        <div className="hbars">
          {stats.byStatus.map(({ s, n }) => (
            <div key={s} className="hbar-row" title={`${s}: ${n}`}>
              <span className="hbar-label">{s}</span>
              <span className="hbar-track"><span className="hbar" style={{ width: `${(n / maxStatus) * 100}%` }} /></span>
              <span className="hbar-value">{n}</span>
            </div>
          ))}
        </div>
        {apps.length === 0 && <p className="muted small">Nothing yet. <Link to="/app/jobs">Find a job to add</Link>.</p>}
      </section>
    </div>
  )
}
