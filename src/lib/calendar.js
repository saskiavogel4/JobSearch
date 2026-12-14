// Calendar helpers: Google Calendar links and an .ics file that works with Google, Apple and Outlook.
const pad = (n) => String(n).padStart(2, '0')
const icsDate = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
const allDay = (iso) => iso.replace(/-/g, '')
const nextDay = (iso) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + 1); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` }

/** All calendar events from the tracker: interviews, deadlines and follow-ups. */
export function eventsFromApps(apps) {
  const ev = []
  for (const a of apps) {
    const what = `${a.title || 'Job'} at ${a.company || '—'}`
    if (a.interview_at) ev.push({ id: `${a.id}-int`, kind: 'Interview', title: `Interview: ${what}`, start: new Date(a.interview_at), minutes: 60, link: a.job_url })
    if (a.deadline) ev.push({ id: `${a.id}-dl`, kind: 'Deadline', title: `Apply by: ${what}`, date: a.deadline, link: a.job_url })
    if (a.follow_up && ['Applied', 'Interviewing'].includes(a.status)) ev.push({ id: `${a.id}-fu`, kind: 'Follow-up', title: `Follow up: ${what}`, date: a.follow_up, link: a.job_url })
  }
  return ev.sort((x, y) => (x.start || new Date(x.date)) - (y.start || new Date(y.date)))
}

export function googleLink(e) {
  const dates = e.start
    ? `${icsDate(e.start)}/${icsDate(new Date(e.start.getTime() + e.minutes * 60000))}`
    : `${allDay(e.date)}/${nextDay(e.date)}`
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates, details: e.link ? `Job posting: ${e.link}` : 'From Stride' })
  return `https://calendar.google.com/calendar/render?${p}`
}

export function downloadIcs(events, filename = 'job-search.ics') {
  const esc = (s) => String(s).replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Stride//Job search//EN', 'CALSCALE:GREGORIAN']
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.id}@stride`, `DTSTAMP:${icsDate(new Date())}`)
    if (e.start) lines.push(`DTSTART:${icsDate(e.start)}`, `DTEND:${icsDate(new Date(e.start.getTime() + e.minutes * 60000))}`)
    else lines.push(`DTSTART;VALUE=DATE:${allDay(e.date)}`, `DTEND;VALUE=DATE:${nextDay(e.date)}`)
    lines.push(`SUMMARY:${esc(e.title)}`)
    if (e.link) lines.push(`URL:${e.link}`, `DESCRIPTION:${esc('Job posting: ' + e.link)}`)
    lines.push('BEGIN:VALARM', 'TRIGGER:-PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'END:VALARM', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
