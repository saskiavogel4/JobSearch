// Builds the tracker as a formatted Excel file (.xlsx) in the browser.
// The library is loaded only when someone clicks "Download Excel".

const STATUS_COLORS = {
  Saved: ['#eeeeea', '#555555'],
  Preparing: ['#fff1d6', '#8a5a00'],
  Applied: ['#dceafe', '#1d4f91'],
  Interviewing: ['#ece0fb', '#5b2e91'],
  Offer: ['#d9f2e3', '#1d6b3f'],
  Rejected: ['#fbe0dc', '#9b2c1f'],
  Withdrawn: ['#eeeeea', '#777777'],
}
const GROUP_BG = ['#e3efe9', '#f3ecdc', '#e4ebf5', '#efe7f3']
const HEADER_BG = '#f1f0ec'
const BORDER = '#d9d7d0'

function toDate(v, withTime) {
  if (!v) return null
  const d = withTime ? new Date(v) : new Date(`${String(v).slice(0, 10)}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function downloadTrackerXlsx({ columns, rows, docs, fileName }) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  const docName = (id) => docs.find((d) => d.id === id)?.name || ''

  // Row 1: stage groups, each spanning its columns.
  const groupRow = []
  const groupColor = {}
  columns.forEach((c, i) => {
    if (!(c.group in groupColor)) groupColor[c.group] = GROUP_BG[Object.keys(groupColor).length % GROUP_BG.length]
    const first = i === 0 || columns[i - 1].group !== c.group
    if (!first) return groupRow.push(null)
    let span = 1
    while (columns[i + span]?.group === c.group) span++
    groupRow.push({ value: c.group.toUpperCase(), columnSpan: span, fontWeight: 'bold', backgroundColor: groupColor[c.group], borderColor: BORDER, alignVertical: 'center', height: 22 })
  })

  // Row 2: column headers.
  const headerRow = columns.map((c) => ({ value: c.label, fontWeight: 'bold', backgroundColor: HEADER_BG, borderColor: BORDER, alignVertical: 'center', wrap: true }))

  const body = rows.map((r) => columns.map((c) => {
    const base = { borderColor: BORDER, alignVertical: 'top' }
    const v = r[c.key]
    if (c.type === 'status') {
      const [bg, fg] = STATUS_COLORS[v] || STATUS_COLORS.Saved
      return { ...base, value: v || '', backgroundColor: bg, textColor: fg, fontWeight: 'bold' }
    }
    if (c.type === 'date' || c.type === 'datetime') {
      const d = toDate(v, c.type === 'datetime')
      return d ? { ...base, type: Date, value: d, format: c.type === 'datetime' ? 'mmm d, yyyy h:mm AM/PM' : 'mmm d, yyyy' } : { ...base, value: '' }
    }
    if (c.type === 'doc') return { ...base, value: docName(v) }
    if (c.type === 'url' && /^https?:\/\/\S+$/i.test(v || '') && v.length < 250) {
      const safe = v.replace(/"/g, '%22')
      return { ...base, type: 'Formula', value: `HYPERLINK("${safe}","Open application")`, textColor: '#1d4f91' }
    }
    return { ...base, value: v == null ? '' : String(v), wrap: c.key === 'notes' }
  }))

  const widths = columns.map((c) => ({ width: Math.max(12, Math.round((c.width || 140) / 7)) }))
  const blob = await writeExcelFile([groupRow, headerRow, ...body], {
    columns: widths,
    stickyRowsCount: 2,
    stickyColumnsCount: 2,
    sheet: 'Applications',
    fontFamily: 'Calibri',
    fontSize: 11,
  }).toBlob()

  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
