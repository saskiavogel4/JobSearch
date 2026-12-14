export const WORKPLACES = ['Remote', 'Hybrid', 'On-site']
export const CONTRACTS = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary']
export const INDUSTRIES = [
  'Technology', 'Marketing & Media', 'Finance & Insurance', 'Healthcare', 'Logistics & Supply Chain',
  'Retail & Consumer', 'Education', 'Energy', 'Nonprofit & Government',
]
export const POSTED = [
  { id: 'any', label: 'Any time', days: Infinity },
  { id: '1', label: 'Last 24 hours', days: 1 },
  { id: '3', label: 'Last 3 days', days: 3 },
  { id: '7', label: 'Last week', days: 7 },
  { id: '30', label: 'Last month', days: 30 },
]
export const AUTH_OPTIONS = [
  { id: 'any', label: 'Any' },
  { id: 'sponsor', label: 'Visa sponsorship available', match: ['Visa sponsorship available'] },
  { id: 'opt', label: 'OPT / CPT friendly', match: ['OPT / CPT friendly', 'Visa sponsorship available'] },
  { id: 'intl', label: 'Open to international applicants', match: ['Open to international applicants', 'Visa sponsorship available'] },
]
export const REGIONS = [
  { id: 'any', label: 'Anywhere' },
  { id: 'national', label: 'National (United States)' },
  { id: 'international', label: 'International' },
]
export const CANDIDATE_TYPES = [
  { id: 'domestic', label: 'Domestic student / worker', auth: 'any' },
  { id: 'intl_student', label: 'International student (F-1, OPT, CPT)', auth: 'opt' },
  { id: 'intl_worker', label: 'International worker (needs sponsorship)', auth: 'sponsor' },
]
export const SORTS = [
  { id: 'fit', label: 'Best fit' },
  { id: 'new', label: 'Newest' },
  { id: 'pay', label: 'Highest salary' },
]

export function defaultFilters(prefs = {}) {
  const ct = CANDIDATE_TYPES.find((c) => c.id === prefs.candidateType)
  return {
    q: '',
    location: '',
    region: 'any',
    workplace: [],
    contract: [],
    industry: [],
    minSalary: prefs.minSalary ? Number(prefs.minSalary) : 0,
    posted: 'any',
    auth: ct?.auth || 'any',
    hideGhost: false,
    sort: 'fit',
  }
}

export function activeFilterCount(f) {
  return (
    (f.location ? 1 : 0) + (f.region !== 'any' ? 1 : 0) + f.workplace.length + f.contract.length +
    f.industry.length + (f.minSalary ? 1 : 0) + (f.posted !== 'any' ? 1 : 0) + (f.auth !== 'any' ? 1 : 0) + (f.hideGhost ? 1 : 0)
  )
}

export function applyFilters(jobs, f) {
  const q = f.q.trim().toLowerCase()
  const loc = f.location.trim().toLowerCase()
  const maxAge = POSTED.find((p) => p.id === f.posted)?.days ?? Infinity
  const authMatch = AUTH_OPTIONS.find((a) => a.id === f.auth)?.match
  const now = Date.now()
  const list = jobs.filter((j) => {
    if (q && !`${j.title} ${j.company} ${j.tags.join(' ')}`.toLowerCase().includes(q)) return false
    if (loc && !`${j.location} ${j.country}`.toLowerCase().includes(loc)) return false
    if (f.region === 'national' && j.country !== 'United States') return false
    if (f.region === 'international' && j.country === 'United States') return false
    if (f.workplace.length && !f.workplace.includes(j.workplace)) return false
    if (f.contract.length && !f.contract.includes(j.contract)) return false
    if (f.industry.length && !f.industry.includes(j.industry)) return false
    if (f.minSalary && j.salaryMax < f.minSalary) return false
    if ((now - new Date(j.postedAt).getTime()) / 86400000 > maxAge) return false
    if (authMatch && !authMatch.includes(j.workAuth)) return false
    if (f.hideGhost && j.insight?.ghost?.risk === 'high') return false
    return true
  })
  const sorters = {
    fit: (a, b) => b.match - a.match,
    new: (a, b) => new Date(b.postedAt) - new Date(a.postedAt),
    pay: (a, b) => b.salaryMax - a.salaryMax,
  }
  return list.sort(sorters[f.sort] || sorters.fit)
}

export function postedLabel(iso) {
  const days = (Date.now() - new Date(iso).getTime()) / 86400000
  if (days < 1) return 'Today'
  if (days < 2) return 'Yesterday'
  if (days < 7) return `${Math.floor(days)} days ago`
  if (days < 14) return '1 week ago'
  return `${Math.floor(days / 7)} weeks ago`
}

export const money = (n) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`)
